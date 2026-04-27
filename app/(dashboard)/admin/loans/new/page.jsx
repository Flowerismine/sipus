'use client'

// app/(dashboard)/admin/loans/new/page.jsx
// Form Peminjaman Baru — 3 Step Wizard
// Step 1: Pilih Anggota → Step 2: Pilih Buku → Step 3: Konfirmasi & Submit

import { useState, useTransition, useRef, useEffect, useCallback } from 'react'
import { useRouter }   from 'next/navigation'
import Link            from 'next/link'
import {
  ArrowLeft, Search, X, Check, ChevronRight,
  Users, BookOpen, Calendar, Loader2, AlertTriangle,
  BookMarked, CheckCircle2, User, Hash, Mail,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  searchMembersForLoan,
  searchBooksForLoan,
  createLoan,
} from '@/lib/actions/loans'
import { getRuntimeSettings } from '@/lib/actions/settings'

// ── Step indicator ────────────────────────────────────────────────────────────

function StepIndicator({ step }) {
  const steps = ['Pilih Anggota', 'Pilih Buku', 'Konfirmasi']
  return (
    <div className="flex items-center gap-0">
      {steps.map((label, i) => {
        const num  = i + 1
        const done = step > num
        const active = step === num
        return (
          <div key={num} className="flex items-center">
            <div className="flex flex-col items-center">
              <div className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-all',
                done   ? 'bg-emerald-500 text-white' :
                active ? 'bg-blue-600 text-white ring-4 ring-blue-100' :
                         'bg-slate-100 text-slate-400'
              )}>
                {done ? <Check size={14} /> : num}
              </div>
              <span className={cn(
                'mt-1.5 text-[11px] font-semibold whitespace-nowrap',
                active ? 'text-blue-600' : done ? 'text-emerald-600' : 'text-slate-400'
              )}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={cn(
                'mb-5 mx-2 h-0.5 w-16 sm:w-24 transition-all',
                step > num ? 'bg-emerald-400' : 'bg-slate-200'
              )} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── Autocomplete search input ─────────────────────────────────────────────────

function SearchAutocomplete({ placeholder, onSearch, results, onSelect, selected, renderItem, renderSelected, isLoading, disabled }) {
  const [open, setOpen]     = useState(false)
  const [query, setQuery]   = useState('')
  const debounceRef         = useRef(null)
  const wrapRef             = useRef(null)

  const handleChange = (e) => {
    const val = e.target.value
    setQuery(val)
    setOpen(true)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => onSearch(val), 300)
  }

  const handleSelect = (item) => {
    onSelect(item)
    setQuery('')
    setOpen(false)
  }

  const handleClear = () => {
    onSelect(null)
    setQuery('')
    setOpen(false)
  }

  // Close on click outside
  useEffect(() => {
    const handler = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  if (selected) {
    return (
      <div className="flex items-center gap-3 rounded-xl border-2 border-blue-200 bg-blue-50 px-4 py-3">
        <div className="flex-1">{renderSelected(selected)}</div>
        {!disabled && (
          <button onClick={handleClear} className="text-slate-400 hover:text-slate-600 flex-shrink-0">
            <X size={15} />
          </button>
        )}
      </div>
    )
  }

  return (
    <div ref={wrapRef} className="relative">
      <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        value={query}
        onChange={handleChange}
        onFocus={() => query && setOpen(true)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
      />
      {isLoading && (
        <Loader2 size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />
      )}
      {open && results.length > 0 && (
        <div className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
          {results.map((item, i) => (
            <button
              key={item.id}
              onClick={() => handleSelect(item)}
              className={cn(
                'w-full px-4 py-3 text-left hover:bg-blue-50 transition-colors',
                i > 0 && 'border-t border-slate-100'
              )}
            >
              {renderItem(item)}
            </button>
          ))}
        </div>
      )}
      {open && query.length > 1 && results.length === 0 && !isLoading && (
        <div className="absolute z-20 mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-4 text-center text-sm text-slate-400 shadow-xl">
          Tidak ditemukan
        </div>
      )}
    </div>
  )
}

// ── Date helper ───────────────────────────────────────────────────────────────

function addDays(dateStr, days) {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

function todayStr() {
  return new Date().toISOString().split('T')[0]
}

function formatDisplayDate(str) {
  if (!str) return '—'
  return new Date(str).toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}

// ── Main component ────────────────────────────────────────────────────────────

export default function NewLoanPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)

  // Step data
  const [selectedMember, setSelectedMember] = useState(null)
  const [selectedBook,   setSelectedBook]   = useState(null)
  const [loanDate,       setLoanDate]       = useState(todayStr())
  const [dueDate,        setDueDate]        = useState(addDays(todayStr(), 7))
  const [notes,          setNotes]          = useState('')
  const [loanDuration,   setLoanDuration]   = useState(7) // dimuat dari settings

  // Search state
  const [memberResults, setMemberResults] = useState([])
  const [bookResults,   setBookResults]   = useState([])
  const [memberLoading, setMemberLoading] = useState(false)
  const [bookLoading,   setBookLoading]   = useState(false)

  // Submit state
  const [isPending, startTransition] = useTransition()
  const [submitError, setSubmitError] = useState('')
  const [submitted,   setSubmitted]   = useState(false)
  const [createdLoan, setCreatedLoan] = useState(null)

  // ── Load loan duration dari settings ─────────────────────
  useEffect(() => {
    getRuntimeSettings().then(s => {
      const days = s?.maxLoanDays ?? 7
      setLoanDuration(days)
      setDueDate(addDays(todayStr(), days))
    }).catch(() => {}) // fallback to default 7
  }, [])

  // Update due_date ketika loan_date berubah (maintain offset dari settings)
  useEffect(() => {
    setDueDate(addDays(loanDate, loanDuration))
  }, [loanDate, loanDuration])

  const handleMemberSearch = useCallback(async (q) => {
    if (!q.trim()) { setMemberResults([]); return }
    setMemberLoading(true)
    const { data } = await searchMembersForLoan(q)
    setMemberResults(data)
    setMemberLoading(false)
  }, [])

  const handleBookSearch = useCallback(async (q) => {
    if (!q.trim()) { setBookResults([]); return }
    setBookLoading(true)
    const { data } = await searchBooksForLoan(q)
    setBookResults(data)
    setBookLoading(false)
  }, [])

  const handleSubmit = () => {
    setSubmitError('')
    startTransition(async () => {
      const res = await createLoan({
        member_id: selectedMember.id,
        book_id:   selectedBook.id,
        loan_date: loanDate,
        due_date:  dueDate,
        notes,
      })
      if (res.error) { setSubmitError(res.error); return }
      setCreatedLoan(res.data)
      setSubmitted(true)
    })
  }

  // ── Sukses ──────────────────────────────────────────────────────────────────

  if (submitted) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100">
            <CheckCircle2 size={32} className="text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">Peminjaman Berhasil!</h2>
          <p className="text-sm text-slate-500 mb-6">
            <span className="font-semibold text-slate-700">{selectedMember?.name}</span> meminjam{' '}
            <span className="font-semibold text-slate-700">"{selectedBook?.title}"</span>.
            Jatuh tempo: <span className="font-semibold text-slate-700">{formatDisplayDate(dueDate)}</span>.
          </p>
          <div className="flex gap-3">
            <Link
              href="/admin/loans"
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors text-center"
            >
              Kembali ke Daftar
            </Link>
            {createdLoan && (
              <Link
                href={`/admin/loans/${createdLoan.id}`}
                className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors text-center"
              >
                Lihat Detail
              </Link>
            )}
          </div>
          <button
            onClick={() => {
              setStep(1); setSelectedMember(null); setSelectedBook(null)
              setLoanDate(todayStr()); setDueDate(addDays(todayStr(), loanDuration))
              setNotes(''); setSubmitted(false); setCreatedLoan(null)
            }}
            className="mt-3 w-full rounded-xl border border-slate-200 py-2 text-sm font-medium text-slate-500 hover:bg-slate-50 transition-colors"
          >
            + Proses Peminjaman Baru Lagi
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Link href="/admin/loans" className="hover:text-slate-600 transition-colors flex items-center gap-1">
          <ArrowLeft size={13} /> Peminjaman
        </Link>
        <span>/</span>
        <span className="text-slate-600">Proses Peminjaman Baru</span>
      </div>

      {/* Step indicator */}
      <div className="flex justify-center py-2">
        <StepIndicator step={step} />
      </div>

      {/* Card */}
      <div className="mx-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">

        {/* ── Step 1: Pilih Anggota ─────────────────────────── */}
        {step === 1 && (
          <div>
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-6 py-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
                <Users size={18} className="text-blue-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-800">Pilih Anggota</h2>
                <p className="text-xs text-slate-400">Cari berdasarkan nama, NIM, atau email</p>
              </div>
            </div>

            <div className="px-6 py-5 space-y-4">
              <SearchAutocomplete
                placeholder="Ketik nama atau NIM anggota…"
                onSearch={handleMemberSearch}
                results={memberResults}
                onSelect={setSelectedMember}
                selected={selectedMember}
                isLoading={memberLoading}
                renderItem={(m) => (
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{m.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {m.nim && <span className="font-mono mr-2">{m.nim}</span>}
                      {m.email}
                    </p>
                  </div>
                )}
                renderSelected={(m) => (
                  <div>
                    <p className="text-xs font-semibold text-blue-500 uppercase tracking-wider mb-1">Anggota Terpilih</p>
                    <p className="text-sm font-bold text-slate-800">{m.name}</p>
                    <p className="text-xs text-slate-500">
                      {m.nim && <span className="font-mono mr-2">{m.nim}</span>}{m.email}
                    </p>
                  </div>
                )}
              />

              {/* Panduan */}
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800">
                <p className="font-semibold mb-1">Perlu diketahui:</p>
                <ul className="space-y-0.5 text-amber-700">
                  <li>• Hanya anggota dengan status <strong>Aktif</strong> yang bisa meminjam</li>
                  <li>• Anggota dengan denda belum lunas tidak dapat meminjam</li>
                  <li>• Maksimal 3 peminjaman aktif per anggota</li>
                </ul>
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-100 px-6 py-4">
              <button
                onClick={() => setStep(2)}
                disabled={!selectedMember}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Lanjut <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* ── Step 2: Pilih Buku ───────────────────────────── */}
        {step === 2 && (
          <div>
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-6 py-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100">
                <BookOpen size={18} className="text-violet-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-800">Pilih Buku</h2>
                <p className="text-xs text-slate-400">Hanya buku dengan stok tersedia yang ditampilkan</p>
              </div>
            </div>

            {/* Ringkasan anggota */}
            <div className="mx-6 mt-4 flex items-center gap-3 rounded-xl bg-blue-50 border border-blue-200 px-4 py-3">
              <User size={14} className="text-blue-500 flex-shrink-0" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-500">Dipinjam oleh</p>
                <p className="text-sm font-bold text-slate-800">{selectedMember?.name}</p>
              </div>
            </div>

            <div className="px-6 py-4">
              <SearchAutocomplete
                placeholder="Ketik judul atau penulis buku…"
                onSearch={handleBookSearch}
                results={bookResults}
                onSelect={setSelectedBook}
                selected={selectedBook}
                isLoading={bookLoading}
                renderItem={(b) => (
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-7 flex-shrink-0 overflow-hidden rounded bg-slate-100">
                      {b.cover_url
                        ? <img src={b.cover_url} alt="" className="h-full w-full object-cover" />
                        : <div className="flex h-full w-full items-center justify-center"><BookOpen size={10} className="text-slate-400" /></div>
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{b.title}</p>
                      <p className="text-xs text-slate-400 truncate">{b.author}</p>
                    </div>
                    <span className={cn(
                      'flex-shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold',
                      b.stock <= 2 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                    )}>
                      Stok: {b.stock}
                    </span>
                  </div>
                )}
                renderSelected={(b) => (
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-8 flex-shrink-0 overflow-hidden rounded bg-slate-100">
                      {b.cover_url
                        ? <img src={b.cover_url} alt="" className="h-full w-full object-cover" />
                        : <div className="flex h-full w-full items-center justify-center"><BookOpen size={12} className="text-slate-400" /></div>
                      }
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-500 mb-0.5">Buku Terpilih</p>
                      <p className="text-sm font-bold text-slate-800">{b.title}</p>
                      <p className="text-xs text-slate-500">{b.author} · Stok: {b.stock}</p>
                    </div>
                  </div>
                )}
              />
            </div>

            <div className="flex justify-between border-t border-slate-100 px-6 py-4">
              <button
                onClick={() => setStep(1)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                ← Kembali
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={!selectedBook}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Lanjut <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* ── Step 3: Konfirmasi ───────────────────────────── */}
        {step === 3 && (
          <div>
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-6 py-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100">
                <Calendar size={18} className="text-emerald-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-800">Konfirmasi Peminjaman</h2>
                <p className="text-xs text-slate-400">Periksa kembali data sebelum menyimpan</p>
              </div>
            </div>

            <div className="px-6 py-5 space-y-5">
              {/* Ringkasan anggota + buku */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-500 mb-2">Anggota</p>
                  <p className="text-sm font-bold text-slate-800 leading-tight">{selectedMember?.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono">{selectedMember?.nim}</p>
                </div>
                <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-500 mb-2">Buku</p>
                  <p className="text-sm font-bold text-slate-800 leading-tight line-clamp-2">{selectedBook?.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedBook?.author}</p>
                </div>
              </div>

              {/* Tanggal */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Tanggal Pinjam
                  </label>
                  <input
                    type="date"
                    value={loanDate}
                    onChange={e => setLoanDate(e.target.value)}
                    max={todayStr()}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-300 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Jatuh Tempo
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    min={loanDate}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-300 transition-all"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">Default: {loanDuration} hari dari tgl pinjam (sesuai pengaturan)</p>
                </div>
              </div>

              {/* Catatan */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Catatan (opsional)
                </label>
                <textarea
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Catatan kondisi buku, pesan khusus, dll."
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-300 transition-all"
                />
              </div>

              {/* Error server */}
              {submitError && (
                <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-4 py-3">
                  <AlertTriangle size={15} className="text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700">{submitError}</p>
                </div>
              )}
            </div>

            <div className="flex justify-between border-t border-slate-100 px-6 py-4">
              <button
                onClick={() => setStep(2)}
                disabled={isPending}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                ← Kembali
              </button>
              <button
                onClick={handleSubmit}
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors disabled:opacity-60"
              >
                {isPending
                  ? <><Loader2 size={14} className="animate-spin" /> Menyimpan…</>
                  : <><BookMarked size={14} /> Konfirmasi Peminjaman</>
                }
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
