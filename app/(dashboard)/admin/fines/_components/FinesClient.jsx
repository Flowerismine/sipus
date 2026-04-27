'use client'

// app/(dashboard)/admin/fines/_components/FinesClient.jsx
// Tabel denda dengan tab status, search, dan tombol lunas per baris

import { useState, useTransition, useCallback, useRef } from 'react'
import { useRouter, usePathname, useSearchParams }       from 'next/navigation'
import Link                                              from 'next/link'
import {
  Search, X, Eye, CheckCircle2, Loader2, Banknote,
  AlertTriangle, BookOpen, Clock, BadgeAlert, TrendingDown,
  ShieldX, ShieldCheck,
} from 'lucide-react'
import { cn }       from '@/lib/utils'
import { payFine }  from '@/lib/actions/fines'

// ── Utils ─────────────────────────────────────────────────────────────────────

function formatRupiah(n) {
  return `Rp ${Number(n ?? 0).toLocaleString('id-ID')}`
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

// ── URL filter hook ───────────────────────────────────────────────────────────

function useFilterNav() {
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const navigate = useCallback((updates) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [k, v] of Object.entries(updates)) {
      if (v === '' || v == null) params.delete(k)
      else params.set(k, String(v))
    }
    if (!('page' in updates)) params.set('page', '1')
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }, [router, pathname, searchParams])

  return { navigate, isPending }
}

// ── Badge: status denda ───────────────────────────────────────────────────────

function FineBadge({ status }) {
  if (status === 'paid') return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
      <CheckCircle2 size={10} /> Lunas
    </span>
  )
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 ring-1 ring-red-200">
      <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" /> Belum Lunas
    </span>
  )
}

// ── Badge: jenis denda ────────────────────────────────────────────────────────

function FineTypeBadge({ fineType, reason }) {
  const isLate   = fineType === 'late'
  const isDamage = fineType === 'damage'
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1',
      isLate   ? 'bg-orange-50 text-orange-700 ring-orange-200' :
      isDamage ? 'bg-violet-50 text-violet-700 ring-violet-200' :
                 'bg-slate-50  text-slate-600  ring-slate-200'
    )}>
      {isLate ? <Clock size={9} /> : <AlertTriangle size={9} />}
      {reason ?? (isLate ? 'Keterlambatan' : 'Kerusakan')}
    </span>
  )
}

// ── Modal konfirmasi bayar (inline) ───────────────────────────────────────────

function PayModal({ fine, onClose, onSuccess }) {
  const [isPending, start]  = useTransition()
  const [method, setMethod] = useState('tunai')
  const [note, setNote]     = useState('')
  const [error, setError]   = useState('')

  const handlePay = () => {
    setError('')
    start(async () => {
      const res = await payFine(fine.id, { paymentMethod: method, paymentNote: note })
      if (res.error) { setError(res.error); return }
      onSuccess(res)
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Banknote size={17} className="text-amber-600" />
            <p className="text-sm font-bold text-slate-800">Konfirmasi Pembayaran</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Info denda */}
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
            <p className="text-xs text-amber-700 font-medium">{fine.members?.name} · {fine.members?.nim}</p>
            <p className="mt-1 text-xs text-amber-600 truncate">{fine.loans?.books?.title}</p>
            <p className="mt-2 text-2xl font-extrabold text-amber-800">{formatRupiah(fine.amount)}</p>
            <p className="text-[11px] text-amber-600">{fine.reason}</p>
          </div>

          {/* Metode */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 uppercase tracking-wide">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-3 gap-2">
              {['tunai', 'transfer', 'qris'].map(m => (
                <button
                  key={m}
                  onClick={() => setMethod(m)}
                  className={cn(
                    'rounded-xl border-2 py-2.5 text-xs font-semibold capitalize transition-all',
                    method === m
                      ? 'border-amber-400 bg-amber-50 text-amber-700'
                      : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                  )}
                >
                  {m.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Catatan */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 uppercase tracking-wide">
              Catatan <span className="normal-case font-normal text-slate-400">(opsional)</span>
            </label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Cth: No. ref transfer, kwitansi…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 placeholder-slate-400 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-100 transition-all"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertTriangle size={14} /> {error}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-all">
              Batal
            </button>
            <button
              onClick={handlePay}
              disabled={isPending}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-50 transition-all"
            >
              {isPending
                ? <><Loader2 size={14} className="animate-spin" /> Memproses…</>
                : <><CheckCircle2 size={14} /> Tandai Lunas</>
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Summary cards ─────────────────────────────────────────────────────────────

function SummaryCards({ stats }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-red-100 bg-red-50 p-4 shadow-sm">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-red-400">Total Belum Lunas</p>
        <p className="mt-1 text-2xl font-extrabold text-red-700">{formatRupiah(stats.totalUnpaid)}</p>
        <p className="mt-0.5 text-xs text-red-500">{stats.unpaidCount} tagihan aktif</p>
      </div>
      <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 shadow-sm">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-500">Sudah Dilunasi</p>
        <p className="mt-1 text-2xl font-extrabold text-emerald-700">{stats.paidCount}</p>
        <p className="mt-0.5 text-xs text-emerald-500">transaksi selesai</p>
      </div>
      <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Total Tagihan</p>
        <p className="mt-1 text-2xl font-extrabold text-slate-700">{stats.unpaidCount + stats.paidCount}</p>
        <p className="mt-0.5 text-xs text-slate-400">semua waktu</p>
      </div>
    </div>
  )
}

// ── Tabel denda ───────────────────────────────────────────────────────────────

function FinesTable({ fines, onPayClick }) {
  if (!fines.length) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
          <Banknote size={26} strokeWidth={1.5} className="text-slate-400" />
        </div>
        <p className="text-sm font-medium text-slate-500">Tidak ada denda ditemukan</p>
        <p className="text-xs text-slate-400">Coba ubah filter atau kata kunci</p>
      </div>
    )
  }

  return (
    <>
      {/* Desktop */}
      <div className="hidden md:block overflow-x-auto">
        <table className="min-w-full">
          <thead className="border-b border-slate-100 bg-slate-50">
            <tr>
              {['Anggota', 'Buku', 'Alasan / Jenis', 'Jumlah', 'Tgl Denda', 'Status', ''].map(h => (
                <th key={h} className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {fines.map(fine => (
              <tr
                key={fine.id}
                className={cn(
                  'group transition-colors duration-100',
                  fine.status === 'unpaid' ? 'hover:bg-red-50/20' : 'hover:bg-emerald-50/20'
                )}
              >
                {/* Anggota */}
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-[10px] font-bold text-white">
                      {fine.members?.name?.charAt(0)?.toUpperCase() ?? '?'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold text-slate-800 truncate max-w-[140px]">
                          {fine.members?.name ?? '—'}
                        </p>
                        {fine.members?.status === 'blocked' && (
                          <span title="Anggota diblokir">
                            <ShieldX size={12} className="text-red-400 flex-shrink-0" />
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-mono text-slate-400">{fine.members?.nim ?? ''}</p>
                    </div>
                  </div>
                </td>

                {/* Buku */}
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <div className="h-9 w-7 flex-shrink-0 overflow-hidden rounded-md bg-slate-100">
                      {fine.loans?.books?.cover_url ? (
                        <img src={fine.loans.books.cover_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <BookOpen size={10} className="text-slate-400" />
                        </div>
                      )}
                    </div>
                    <p className="text-sm text-slate-700 truncate max-w-[180px]">
                      {fine.loans?.books?.title ?? '—'}
                    </p>
                  </div>
                </td>

                {/* Alasan */}
                <td className="px-5 py-3.5">
                  <FineTypeBadge fineType={fine.fine_type} reason={fine.reason} />
                </td>

                {/* Jumlah */}
                <td className="px-5 py-3.5">
                  <p className={cn(
                    'text-sm font-bold',
                    fine.status === 'unpaid' ? 'text-red-600' : 'text-slate-600'
                  )}>
                    {formatRupiah(fine.amount)}
                  </p>
                </td>

                {/* Tgl denda */}
                <td className="px-5 py-3.5 text-xs text-slate-500">
                  {formatDate(fine.created_at)}
                  {fine.paid_at && (
                    <p className="text-[10px] text-emerald-500">Lunas {formatDate(fine.paid_at)}</p>
                  )}
                </td>

                {/* Status */}
                <td className="px-5 py-3.5">
                  <FineBadge status={fine.status} />
                </td>

                {/* Aksi */}
                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link
                      href={`/admin/fines/${fine.id}`}
                      title="Detail"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                    >
                      <Eye size={14} />
                    </Link>
                    {fine.status === 'unpaid' && (
                      <button
                        onClick={() => onPayClick(fine)}
                        title="Tandai Lunas"
                        className="flex h-7 items-center gap-1 rounded-lg bg-amber-50 px-2.5 text-xs font-semibold text-amber-700 hover:bg-amber-100 transition-colors"
                      >
                        <CheckCircle2 size={12} /> Lunas
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden divide-y divide-slate-100">
        {fines.map(fine => (
          <div key={fine.id} className="flex items-start gap-3 p-4">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-xs font-bold text-white">
              {fine.members?.name?.charAt(0)?.toUpperCase() ?? '?'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-800 truncate">{fine.members?.name}</p>
                <FineBadge status={fine.status} />
              </div>
              <p className="text-xs text-slate-500 truncate">{fine.loans?.books?.title}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <FineTypeBadge fineType={fine.fine_type} reason={fine.reason} />
                <span className={cn('text-sm font-extrabold', fine.status === 'unpaid' ? 'text-red-600' : 'text-slate-500')}>
                  {formatRupiah(fine.amount)}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <Link href={`/admin/fines/${fine.id}`} className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100">
                <Eye size={14} />
              </Link>
              {fine.status === 'unpaid' && (
                <button onClick={() => onPayClick(fine)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100">
                  <CheckCircle2 size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

// ── Main FinesClient ──────────────────────────────────────────────────────────

export default function FinesClient({
  initialFines,
  initialCount,
  initialTotalPages,
  currentPage,
  currentSearch,
  currentStatus,
  stats,
}) {
  const { navigate, isPending } = useFilterNav()
  const [localSearch, setLocalSearch] = useState(currentSearch)
  const [payTarget,   setPayTarget]   = useState(null)
  const [successMsg,  setSuccessMsg]  = useState('')

  const TABS = [
    { value: 'unpaid', label: 'Belum Lunas', count: stats.unpaidCount },
    { value: 'paid',   label: 'Sudah Lunas', count: stats.paidCount   },
    { value: 'all',    label: 'Semua',        count: null              },
  ]

  const pageStart = (currentPage - 1) * 12 + 1
  const pageEnd   = Math.min(currentPage * 12, initialCount)

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    navigate({ search: localSearch })
  }

  const handlePaySuccess = (res) => {
    setPayTarget(null)
    setSuccessMsg(
      res.memberUnblocked
        ? 'Denda dilunasi & anggota berhasil di-unblock!'
        : `Denda dilunasi. Sisa ${res.remainingFines} denda belum lunas.`
    )
    setTimeout(() => setSuccessMsg(''), 4000)
    navigate({ page: currentPage })   // refresh data
  }

  return (
    <>
      {/* Modal bayar */}
      {payTarget && (
        <PayModal
          fine={payTarget}
          onClose={() => setPayTarget(null)}
          onSuccess={handlePaySuccess}
        />
      )}

      <div className="space-y-5">
        {/* Summary */}
        <SummaryCards stats={stats} />

        {/* Toast sukses */}
        {successMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 shadow-sm">
            <ShieldCheck size={15} />
            {successMsg}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Tabs */}
            <div className="flex gap-1 rounded-xl border border-slate-100 bg-slate-50 p-1 w-fit">
              {TABS.map(t => (
                <button
                  key={t.value}
                  onClick={() => navigate({ status: t.value })}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all',
                    currentStatus === t.value
                      ? 'bg-white text-slate-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  )}
                >
                  {t.label}
                  {t.count != null && (
                    <span className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                      currentStatus === t.value
                        ? t.value === 'unpaid' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-500'
                    )}>
                      {t.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Search */}
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={localSearch}
                onChange={e => setLocalSearch(e.target.value)}
                placeholder="Cari nama anggota…"
                className="w-full sm:w-72 rounded-xl border border-slate-200 bg-white py-2 pl-8.5 pr-8 text-sm text-slate-700 placeholder-slate-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-300 transition-all"
              />
              {localSearch && (
                <button type="button" onClick={() => { setLocalSearch(''); navigate({ search: '' }) }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X size={13} />
                </button>
              )}
            </form>
          </div>

          {/* Tabel */}
          <div className={cn('relative', isPending && 'opacity-60 pointer-events-none')}>
            {isPending && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50">
                <Loader2 size={24} className="animate-spin text-amber-500" />
              </div>
            )}
            <FinesTable fines={initialFines} onPayClick={setPayTarget} />
          </div>

          {/* Pagination */}
          {initialCount > 0 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
              <p className="text-xs text-slate-400">
                {pageStart}–{pageEnd} dari {initialCount.toLocaleString('id-ID')} denda
              </p>
              {initialTotalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => navigate({ page: currentPage - 1 })}
                    disabled={currentPage <= 1}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >‹</button>
                  {Array.from({ length: Math.min(5, initialTotalPages) }, (_, i) => {
                    const p = Math.max(1, Math.min(currentPage - 2, initialTotalPages - 4)) + i
                    return (
                      <button key={p} onClick={() => navigate({ page: p })}
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-lg text-xs font-medium transition-colors',
                          p === currentPage
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 text-slate-500 hover:bg-slate-50'
                        )}
                      >{p}</button>
                    )
                  })}
                  <button
                    onClick={() => navigate({ page: currentPage + 1 })}
                    disabled={currentPage >= initialTotalPages}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >›</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
