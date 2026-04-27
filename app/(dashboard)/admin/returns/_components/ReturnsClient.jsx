'use client'

// app/(dashboard)/admin/returns/_components/ReturnsClient.jsx
// Komponen interaktif form pengembalian buku

import { useState, useTransition, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  Search, X, RotateCcw, Loader2, AlertTriangle, CheckCircle2,
  BookOpen, User, Hash, Clock, Calendar, History, ChevronRight,
  BadgeAlert, Banknote, Package, BookCheck,
} from 'lucide-react'
import { cn }                         from '@/lib/utils'
import {
  getActiveLoansByMember,
  processReturn,
  calculateFine,
} from '@/lib/actions/returns'

// ── Konstanta ─────────────────────────────────────────────────────────────────

const CONDITION_OPTIONS = [
  { value: 'baik',        label: 'Baik',         desc: 'Tidak ada kerusakan',          cls: 'border-emerald-200 bg-emerald-50 text-emerald-700',    dot: 'bg-emerald-500',  fine: 0         },
  { value: 'rusak_ringan', label: 'Rusak Ringan', desc: 'Lecet / robek kecil',          cls: 'border-amber-200  bg-amber-50  text-amber-700',        dot: 'bg-amber-400',    fine: 25_000    },
  { value: 'rusak_berat',  label: 'Rusak Berat',  desc: 'Kerusakan signifikan',         cls: 'border-orange-200 bg-orange-50 text-orange-700',       dot: 'bg-orange-500',   fine: 75_000    },
  { value: 'hilang',       label: 'Hilang',       desc: 'Buku tidak dapat dikembalikan', cls: 'border-red-200    bg-red-50    text-red-700',           dot: 'bg-red-500',      fine: 150_000   },
]

const FINE_PER_DAY = 1_000

// ── Utils ─────────────────────────────────────────────────────────────────────

function formatRupiah(amount) {
  return `Rp ${amount.toLocaleString('id-ID')}`
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

function calcDaysLate(dueDate, returnDate) {
  const due = new Date(dueDate);    due.setHours(0, 0, 0, 0)
  const ret = new Date(returnDate); ret.setHours(0, 0, 0, 0)
  return Math.max(0, Math.round((ret - due) / 86_400_000))
}

function today() {
  return new Date().toISOString().split('T')[0]
}

// ── Badge status pinjaman ─────────────────────────────────────────────────────

function LoanStatusBadge({ dueDate }) {
  const days = calcDaysLate(dueDate, today())
  if (days > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 ring-1 ring-red-200">
        <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
        Terlambat {days} hari
      </span>
    )
  }
  const now   = new Date(); now.setHours(0,0,0,0)
  const due   = new Date(dueDate); due.setHours(0,0,0,0)
  const sisa  = Math.round((due - now) / 86_400_000)
  if (sisa <= 0) return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600 ring-1 ring-red-200">
      Jatuh tempo hari ini!
    </span>
  )
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200">
      {sisa} hari lagi
    </span>
  )
}

// ── Step 1: Cari anggota ──────────────────────────────────────────────────────

function MemberSearch({ onResult }) {
  const [query, setQuery]       = useState('')
  const [isPending, start]      = useTransition()
  const [error, setError]       = useState('')
  const inputRef                = useRef(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  const handleSearch = () => {
    if (!query.trim()) return
    setError('')
    start(async () => {
      const res = await getActiveLoansByMember(query.trim())
      if (res.error) { setError(res.error); return }
      if (!res.member) { setError('Anggota tidak ditemukan.'); return }
      onResult(res)
    })
  }

  const handleKey = (e) => {
    if (e.key === 'Enter') handleSearch()
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100">
          <User size={17} className="text-emerald-600" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-800">Cari Anggota</p>
          <p className="text-xs text-slate-500">Masukkan nama, NIM, atau ID anggota</p>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Cth: 0210123456 atau Budi Santoso"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100 transition-all"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X size={14} />
            </button>
          )}
        </div>
        <button
          onClick={handleSearch}
          disabled={isPending || !query.trim()}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isPending ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
          Cari
        </button>
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle size={14} />
          {error}
        </div>
      )}

      <p className="mt-4 text-xs text-slate-400">
        💡 Gunakan barcode scanner untuk input NIM lebih cepat
      </p>
    </div>
  )
}

// ── Step 2: Pilih buku yang dikembalikan ─────────────────────────────────────

function LoanSelector({ member, loans, selectedLoanId, onSelect, onReset }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Member info bar */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-emerald-50 px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
            {member.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">{member.name}</p>
            <p className="text-xs text-slate-500">{member.nim} · {member.email}</p>
          </div>
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-white hover:text-slate-700 transition-all"
        >
          <X size={13} />
          Ganti
        </button>
      </div>

      <div className="p-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
          {loans.length} Buku Sedang Dipinjam — Pilih yang dikembalikan
        </p>

        {loans.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <BookCheck size={32} className="text-slate-300" />
            <p className="text-sm font-medium text-slate-500">Tidak ada buku yang sedang dipinjam</p>
            <p className="text-xs text-slate-400">Anggota ini tidak memiliki pinjaman aktif</p>
          </div>
        ) : (
          <div className="space-y-2">
            {loans.map(loan => {
              const isSelected = selectedLoanId === loan.id
              const daysLate   = calcDaysLate(loan.due_date, today())
              return (
                <button
                  key={loan.id}
                  onClick={() => onSelect(isSelected ? null : loan.id)}
                  className={cn(
                    'w-full rounded-xl border-2 p-4 text-left transition-all',
                    isSelected
                      ? 'border-emerald-400 bg-emerald-50 shadow-sm'
                      : daysLate > 0
                        ? 'border-red-100 bg-red-50/30 hover:border-red-200 hover:bg-red-50'
                        : 'border-slate-100 bg-slate-50 hover:border-slate-200 hover:bg-white'
                  )}
                >
                  <div className="flex items-start gap-3">
                    {/* Cover placeholder */}
                    <div className="flex-shrink-0 h-14 w-10 rounded-lg bg-slate-200 overflow-hidden">
                      {loan.books?.cover_url ? (
                        <img src={loan.books.cover_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <BookOpen size={16} className="text-slate-400" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{loan.books?.title}</p>
                      <p className="text-xs text-slate-500">{loan.books?.author}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <LoanStatusBadge dueDate={loan.due_date} />
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Calendar size={11} />
                          Jatuh tempo {formatDate(loan.due_date)}
                        </span>
                      </div>
                      {daysLate > 0 && (
                        <p className="mt-1.5 text-xs font-semibold text-red-600">
                          Estimasi denda: {formatRupiah(daysLate * FINE_PER_DAY)}
                        </p>
                      )}
                    </div>

                    {/* Checkbox */}
                    <div className={cn(
                      'flex-shrink-0 flex h-5 w-5 items-center justify-center rounded-full border-2 transition-all',
                      isSelected ? 'border-emerald-500 bg-emerald-500' : 'border-slate-300 bg-white'
                    )}>
                      {isSelected && <CheckCircle2 size={14} className="text-white" />}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Step 3: Form kondisi + preview denda ─────────────────────────────────────

function ReturnForm({ loan, member, onDone, onCancel }) {
  const [condition, setCondition] = useState('baik')
  const [isPending, start]        = useTransition()
  const [error, setError]         = useState('')
  const [success, setSuccess]     = useState(null)

  const returnDate = today()
  const daysLate   = calcDaysLate(loan.due_date, returnDate)
  const lateFine   = daysLate * FINE_PER_DAY
  const condData   = CONDITION_OPTIONS.find(c => c.value === condition)
  const damageFine = condData?.fine ?? 0
  const totalFine  = lateFine + damageFine

  const noRestock  = ['rusak_berat', 'hilang'].includes(condition)

  const handleSubmit = () => {
    setError('')
    start(async () => {
      const res = await processReturn(loan.id, condition, returnDate)
      if (res.error) { setError(res.error); return }
      setSuccess(res)
    })
  }

  // ── Sukses ───────────────────────────────────────────
  if (success) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
          <CheckCircle2 size={32} className="text-emerald-600" />
        </div>
        <h3 className="text-lg font-bold text-emerald-800">Pengembalian Berhasil!</h3>
        <p className="mt-1 text-sm text-emerald-700">
          <span className="font-semibold">{loan.books?.title}</span> oleh{' '}
          <span className="font-semibold">{member.name}</span>
        </p>

        {success.totalFine > 0 && (
          <div className="mx-auto mt-4 max-w-xs rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
            <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Total Denda</p>
            <p className="text-2xl font-bold text-amber-800">{formatRupiah(success.totalFine)}</p>
            {success.daysLate > 0 && (
              <p className="text-xs text-amber-600">Keterlambatan {success.daysLate} hari ({formatRupiah(success.lateFine)})</p>
            )}
            {success.damageFine > 0 && (
              <p className="text-xs text-amber-600">Denda kerusakan: {formatRupiah(success.damageFine)}</p>
            )}
            <p className="mt-1 text-xs text-amber-600 font-medium">Status: Belum lunas — lakukan pembayaran di modul Denda</p>
          </div>
        )}

        {success.totalFine === 0 && (
          <p className="mt-3 text-sm text-emerald-600">Tidak ada denda 🎉</p>
        )}

        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={onDone}
            className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-all"
          >
            Pengembalian Berikutnya
          </button>
          <Link
            href="/admin/returns/history"
            className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-all"
          >
            Lihat Riwayat
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Buku yang dipilih */}
      <div className="border-b border-slate-100 bg-slate-50 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="h-12 w-9 flex-shrink-0 rounded-lg bg-slate-200 overflow-hidden">
            {loan.books?.cover_url ? (
              <img src={loan.books.cover_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <BookOpen size={14} className="text-slate-400" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-slate-800 truncate">{loan.books?.title}</p>
            <p className="text-xs text-slate-500">{loan.books?.author}</p>
          </div>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Info tanggal */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Tgl Pinjam',  val: formatDate(loan.loan_date) },
            { label: 'Jatuh Tempo', val: formatDate(loan.due_date)  },
            { label: 'Tgl Kembali', val: formatDate(returnDate)     },
          ].map(({ label, val }) => (
            <div key={label} className="rounded-xl bg-slate-50 px-3 py-2.5 text-center">
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
              <p className="mt-0.5 text-xs font-bold text-slate-700">{val}</p>
            </div>
          ))}
        </div>

        {/* Kondisi buku */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Kondisi Buku
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CONDITION_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => setCondition(opt.value)}
                className={cn(
                  'rounded-xl border-2 p-3 text-left transition-all',
                  condition === opt.value
                    ? opt.cls + ' border-current shadow-sm'
                    : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                )}
              >
                <div className={cn('mb-1.5 h-2 w-2 rounded-full', opt.dot)} />
                <p className="text-xs font-bold">{opt.label}</p>
                <p className="text-[10px] opacity-75">{opt.desc}</p>
                {opt.fine > 0 && (
                  <p className="mt-1 text-[10px] font-semibold text-red-600">+{formatRupiah(opt.fine)}</p>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Preview denda */}
        <div className={cn(
          'rounded-xl border p-4',
          totalFine > 0 ? 'border-amber-200 bg-amber-50' : 'border-emerald-200 bg-emerald-50'
        )}>
          <div className="flex items-center gap-2 mb-3">
            <Banknote size={15} className={totalFine > 0 ? 'text-amber-600' : 'text-emerald-600'} />
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Ringkasan Denda</p>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">
                Keterlambatan
                {daysLate > 0 && <span className="ml-1 font-medium text-red-600">({daysLate} hari)</span>}
              </span>
              <span className={cn('font-semibold', lateFine > 0 ? 'text-red-600' : 'text-slate-400')}>
                {lateFine > 0 ? formatRupiah(lateFine) : 'Tidak ada'}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Kerusakan ({condData?.label})</span>
              <span className={cn('font-semibold', damageFine > 0 ? 'text-red-600' : 'text-slate-400')}>
                {damageFine > 0 ? formatRupiah(damageFine) : 'Tidak ada'}
              </span>
            </div>
            <div className="border-t border-current/20 pt-1.5 flex justify-between">
              <span className="text-sm font-bold text-slate-700">Total Denda</span>
              <span className={cn('text-base font-extrabold', totalFine > 0 ? 'text-amber-700' : 'text-emerald-600')}>
                {totalFine > 0 ? formatRupiah(totalFine) : 'Rp 0'}
              </span>
            </div>
          </div>

          {noRestock && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-700">
              <BadgeAlert size={13} />
              Stok buku tidak akan bertambah karena kondisi {condData?.label.toLowerCase()}
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertTriangle size={14} />
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <button
            onClick={onCancel}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-all"
          >
            Batal
          </button>
          <button
            onClick={handleSubmit}
            disabled={isPending}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isPending ? (
              <><Loader2 size={15} className="animate-spin" /> Memproses...</>
            ) : (
              <><RotateCcw size={15} /> Proses Pengembalian</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main ReturnsClient ────────────────────────────────────────────────────────

export default function ReturnsClient() {
  const [memberData,     setMemberData]     = useState(null)   // { member, loans }
  const [selectedLoanId, setSelectedLoanId] = useState(null)
  const [resetKey,       setResetKey]       = useState(0)

  const selectedLoan = memberData?.loans?.find(l => l.id === selectedLoanId) ?? null

  const handleMemberResult = (res) => {
    setMemberData(res)
    setSelectedLoanId(null)
  }

  const handleReset = () => {
    setMemberData(null)
    setSelectedLoanId(null)
    setResetKey(k => k + 1)
  }

  const handleReturnDone = () => {
    // Refresh loan list for same member
    handleReset()
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_400px]">
      {/* Kolom kiri: Cari & Pilih */}
      <div className="space-y-4">
        {/* Step 1: cari anggota */}
        {!memberData && (
          <MemberSearch key={resetKey} onResult={handleMemberResult} />
        )}

        {/* Step 2: daftar pinjaman */}
        {memberData && !selectedLoan && (
          <LoanSelector
            member={memberData.member}
            loans={memberData.loans}
            selectedLoanId={selectedLoanId}
            onSelect={setSelectedLoanId}
            onReset={handleReset}
          />
        )}

        {/* Step 3: form kondisi + konfirmasi */}
        {selectedLoan && (
          <ReturnForm
            loan={selectedLoan}
            member={memberData.member}
            onDone={handleReturnDone}
            onCancel={() => setSelectedLoanId(null)}
          />
        )}
      </div>

      {/* Kolom kanan: Panel info */}
      <div className="space-y-4">
        {/* Panduan cepat */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Panduan Proses</p>
          <div className="space-y-3">
            {[
              { num: '1', title: 'Cari Anggota',     desc: 'Input NIM atau nama anggota' },
              { num: '2', title: 'Pilih Buku',        desc: 'Pilih buku yang dikembalikan' },
              { num: '3', title: 'Periksa Kondisi',   desc: 'Tentukan kondisi fisik buku' },
              { num: '4', title: 'Konfirmasi',        desc: 'Proses & catat denda jika ada' },
            ].map(s => (
              <div key={s.num} className="flex items-start gap-3">
                <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-700">
                  {s.num}
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-700">{s.title}</p>
                  <p className="text-[11px] text-slate-500">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tarif denda */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Tabel Denda</p>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Keterlambatan</span>
              <span className="font-semibold text-slate-800">Rp 1.000 / hari</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Rusak ringan</span>
              <span className="font-semibold text-amber-700">+ Rp 25.000</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Rusak berat</span>
              <span className="font-semibold text-orange-700">+ Rp 75.000</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Hilang</span>
              <span className="font-semibold text-red-700">+ Rp 150.000</span>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-400">
            * Rusak berat & hilang: stok tidak bertambah
          </p>
        </div>

        {/* Link riwayat */}
        <Link
          href="/admin/returns/history"
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:bg-slate-50 transition-all group"
        >
          <div className="flex items-center gap-3">
            <History size={17} className="text-slate-500" />
            <div>
              <p className="text-sm font-semibold text-slate-700">Riwayat Pengembalian</p>
              <p className="text-xs text-slate-500">Lihat semua transaksi hari ini</p>
            </div>
          </div>
          <ChevronRight size={16} className="text-slate-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </div>
  )
}
