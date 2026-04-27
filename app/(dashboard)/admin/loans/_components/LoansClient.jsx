'use client'

// app/(dashboard)/admin/loans/_components/LoansClient.jsx

import { useState, useTransition, useCallback } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Plus, Search, X, Eye, RotateCcw,
  BookMarked, Loader2, AlertTriangle, Clock, CheckCircle2,
  BookX, Calendar,
} from 'lucide-react'
import { cn, formatDateShort } from '@/lib/utils'
import { updateLoanStatus }    from '@/lib/actions/loans'

// ── URL nav hook ──────────────────────────────────────────────────────────────

function useFilterNav() {
  const router      = useRouter()
  const pathname    = usePathname()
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

// ── Loan status badge ─────────────────────────────────────────────────────────

export function LoanStatusBadge({ status }) {
  const map = {
    active:   { cls: 'bg-blue-50   text-blue-700   ring-blue-200',   dot: 'bg-blue-500',            label: 'Dipinjam'      },
    overdue:  { cls: 'bg-red-50    text-red-700    ring-red-200',    dot: 'bg-red-500 animate-pulse', label: 'Terlambat'    },
    returned: { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500',       label: 'Dikembalikan'  },
    lost:     { cls: 'bg-slate-100  text-slate-600  ring-slate-200', dot: 'bg-slate-400',            label: 'Hilang'        },
  }
  const s = map[status] ?? map.returned
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1', s.cls)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} />
      {s.label}
    </span>
  )
}

// ── Sisa hari countdown ───────────────────────────────────────────────────────

function DaysLeft({ dueDate, status }) {
  if (status === 'returned') {
    return <span className="text-xs text-slate-300">—</span>
  }
  if (status === 'lost') {
    return <span className="text-xs text-slate-400">Hilang</span>
  }

  const today = new Date(); today.setHours(0, 0, 0, 0)
  const due   = new Date(dueDate); due.setHours(0, 0, 0, 0)
  const diff  = Math.round((due - today) / (1000 * 60 * 60 * 24))

  if (diff < 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600">
        <AlertTriangle size={11} />
        {Math.abs(diff)} hari lewat
      </span>
    )
  }
  if (diff === 0) {
    return <span className="text-xs font-bold text-red-500">Hari ini!</span>
  }
  if (diff <= 2) {
    return <span className="text-xs font-semibold text-red-500">{diff} hari lagi</span>
  }
  return <span className="text-xs text-slate-500">{diff} hari lagi</span>
}

// ── Tombol kembalikan (inline) ────────────────────────────────────────────────

function ReturnButton({ loanId, onDone }) {
  const [open, setOpen]       = useState(false)
  const [isPending, start]    = useTransition()
  const [error, setError]     = useState('')

  const handleReturn = () => {
    setError('')
    start(async () => {
      const res = await updateLoanStatus(loanId, 'returned')
      if (res.error) { setError(res.error); return }
      setOpen(false)
      onDone()
    })
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        title="Kembalikan buku"
        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-emerald-100 hover:text-emerald-700 transition-colors"
      >
        <RotateCcw size={13} />
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div className="relative z-10 w-full max-w-xs rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 mb-4">
          <RotateCcw size={20} className="text-emerald-600" />
        </div>
        <h3 className="text-base font-bold text-slate-800 mb-1">Konfirmasi Pengembalian</h3>
        <p className="text-sm text-slate-500 mb-5">
          Stok buku akan bertambah +1 setelah pengembalian dikonfirmasi.
        </p>
        {error && (
          <p className="mb-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{error}</p>
        )}
        <div className="flex gap-3">
          <button
            onClick={() => setOpen(false)}
            className="flex-1 rounded-xl border border-slate-200 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Batal
          </button>
          <button
            onClick={handleReturn}
            disabled={isPending}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors disabled:opacity-60"
          >
            {isPending ? <Loader2 size={13} className="animate-spin" /> : <><CheckCircle2 size={13} /> Kembalikan</>}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Tabs config ───────────────────────────────────────────────────────────────

const TABS = [
  { value: 'all',      label: 'Semua',         icon: BookMarked  },
  { value: 'active',   label: 'Aktif',          icon: Clock       },
  { value: 'overdue',  label: 'Terlambat',      icon: AlertTriangle },
  { value: 'returned', label: 'Dikembalikan',   icon: CheckCircle2 },
  { value: 'lost',     label: 'Hilang',         icon: BookX       },
]

// ── Komponen utama ────────────────────────────────────────────────────────────

export default function LoansClient({
  initialLoans, initialCount, initialTotalPages,
  currentPage, currentSearch, currentStatus, stats,
}) {
  const router = useRouter()
  const { navigate, isPending } = useFilterNav()
  const [localSearch, setLocalSearch] = useState(currentSearch)

  const handleSearchSubmit = (e) => { e.preventDefault(); navigate({ search: localSearch }) }
  const clearSearch = () => { setLocalSearch(''); navigate({ search: '' }) }
  const refresh = () => navigate({})

  const pageStart = initialCount === 0 ? 0 : (currentPage - 1) * 12 + 1
  const pageEnd   = Math.min(currentPage * 12, initialCount)

  return (
    <>
      {/* ── Tabs ─────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 w-fit">
        {TABS.map(tab => {
          const count = stats[tab.value] ?? null
          return (
            <button
              key={tab.value}
              onClick={() => navigate({ status: tab.value })}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
                currentStatus === tab.value
                  ? tab.value === 'overdue'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              )}
            >
              {tab.label}
              {tab.value === 'overdue' && (stats.overdue ?? 0) > 0 && (
                <span className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                  currentStatus === 'overdue' ? 'bg-white/20 text-white' : 'bg-red-100 text-red-600'
                )}>
                  {stats.overdue}
                </span>
              )}
              {tab.value === 'active' && (stats.active ?? 0) > 0 && currentStatus !== 'active' && (
                <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-600">
                  {stats.active}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* ── Toolbar ──────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={localSearch}
            onChange={e => setLocalSearch(e.target.value)}
            placeholder="Cari nama anggota atau judul buku…"
            className="w-full sm:w-80 rounded-xl border border-slate-200 bg-white py-2 pl-8.5 pr-8 text-sm text-slate-700 placeholder-slate-400 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-300 transition-all"
          />
          {localSearch && (
            <button type="button" onClick={clearSearch} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X size={13} />
            </button>
          )}
        </form>

        <Link
          href="/admin/loans/new"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-blue-200 hover:bg-blue-700 transition-colors flex-shrink-0"
        >
          <Plus size={15} />
          Proses Peminjaman Baru
        </Link>
      </div>

      {/* ── Tabel ────────────────────────────────────────── */}
      <div className={cn(
        'overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm relative',
        isPending && 'opacity-60 pointer-events-none'
      )}>
        {isPending && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50">
            <Loader2 size={24} className="animate-spin text-blue-500" />
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                {[
                  { label: 'Anggota',      w: '' },
                  { label: 'Buku',         w: '' },
                  { label: 'Tgl Pinjam',   w: 'w-28' },
                  { label: 'Jatuh Tempo',  w: 'w-28' },
                  { label: 'Sisa Hari',    w: 'w-28' },
                  { label: 'Status',       w: 'w-32' },
                  { label: '',             w: 'w-20' },
                ].map(({ label, w }) => (
                  <th key={label} className={cn('px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-500', w)}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {initialLoans.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                        <BookMarked size={26} strokeWidth={1.5} className="text-slate-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-600">Tidak ada peminjaman</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {currentSearch ? 'Coba ubah kata kunci' : 'Belum ada transaksi'}
                        </p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                initialLoans.map(loan => (
                  <tr
                    key={loan.id}
                    className={cn(
                      'group transition-colors duration-100',
                      loan.status === 'overdue'
                        ? 'bg-red-50/30 hover:bg-red-50/60'
                        : 'hover:bg-blue-50/20'
                    )}
                  >
                    {/* Anggota */}
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-violet-500 text-[10px] font-bold text-white">
                          {loan.members?.name?.charAt(0)?.toUpperCase() ?? '?'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate max-w-[150px]">
                            {loan.members?.name ?? '—'}
                          </p>
                          <p className="text-[10px] font-mono text-slate-400">
                            {loan.members?.nim ?? loan.members?.email ?? ''}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Buku */}
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-7 flex-shrink-0 overflow-hidden rounded-md bg-gradient-to-br from-slate-100 to-slate-200 shadow-sm">
                          {loan.books?.cover_url ? (
                            <img src={loan.books.cover_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <BookMarked size={10} className="text-slate-400" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate max-w-[180px]">
                            {loan.books?.title ?? '—'}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate max-w-[180px]">
                            {loan.books?.author ?? ''}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Tgl pinjam */}
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {formatDateShort(loan.loan_date)}
                    </td>

                    {/* Jatuh tempo */}
                    <td className="px-5 py-3">
                      <span className={cn(
                        'text-xs',
                        loan.status === 'overdue' ? 'font-semibold text-red-600' : 'text-slate-500'
                      )}>
                        {formatDateShort(loan.due_date)}
                      </span>
                    </td>

                    {/* Sisa hari */}
                    <td className="px-5 py-3">
                      <DaysLeft dueDate={loan.due_date} status={loan.status} />
                    </td>

                    {/* Status */}
                    <td className="px-5 py-3">
                      <LoanStatusBadge status={loan.status} />
                    </td>

                    {/* Aksi */}
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link
                          href={`/admin/loans/${loan.id}`}
                          title="Lihat detail"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                        >
                          <Eye size={14} />
                        </Link>
                        {['active', 'overdue'].includes(loan.status) && (
                          <ReturnButton loanId={loan.id} onDone={refresh} />
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {initialCount > 0 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
            <p className="text-xs text-slate-400">
              {pageStart}–{pageEnd} dari {initialCount.toLocaleString('id-ID')} transaksi
            </p>
            {initialTotalPages > 1 && (
              <div className="flex items-center gap-1">
                <button onClick={() => navigate({ page: currentPage - 1 })} disabled={currentPage <= 1}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">‹</button>
                {Array.from({ length: Math.min(5, initialTotalPages) }, (_, i) => {
                  const p = Math.max(1, Math.min(currentPage - 2, initialTotalPages - 4)) + i
                  return (
                    <button key={p} onClick={() => navigate({ page: p })}
                      className={cn('flex h-7 w-7 items-center justify-center rounded-lg text-xs font-medium transition-colors',
                        p === currentPage ? 'bg-slate-900 text-white' : 'border border-slate-200 text-slate-500 hover:bg-slate-50'
                      )}>{p}</button>
                  )
                })}
                <button onClick={() => navigate({ page: currentPage + 1 })} disabled={currentPage >= initialTotalPages}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">›</button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}
