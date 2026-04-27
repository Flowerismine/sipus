'use client'

// app/(dashboard)/admin/returns/_components/ReturnHistoryClient.jsx
// Tabel riwayat pengembalian dengan filter tanggal & search

import { useState, useTransition, useCallback } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Search, X, Calendar, Filter, ChevronLeft, ChevronRight,
  BookOpen, CheckCircle2, AlertTriangle, Banknote, RotateCcw,
  BadgeCheck, BookX, Loader2,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ── Utils ─────────────────────────────────────────────────────────────────────

function formatRupiah(amount) {
  if (!amount) return null
  return `Rp ${Number(amount).toLocaleString('id-ID')}`
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

function today() {
  return new Date().toISOString().split('T')[0]
}

// ── URL nav hook ──────────────────────────────────────────────────────────────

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

// ── Kondisi buku badge ────────────────────────────────────────────────────────

function ConditionBadge({ condition }) {
  const map = {
    baik:         { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', label: 'Baik'         },
    rusak_ringan:  { cls: 'bg-amber-50  text-amber-700  ring-amber-200',    label: 'Rusak Ringan'  },
    rusak_berat:   { cls: 'bg-orange-50 text-orange-700 ring-orange-200',   label: 'Rusak Berat'   },
    hilang:        { cls: 'bg-red-50    text-red-700    ring-red-200',      label: 'Hilang'        },
  }
  const s = map[condition] ?? map.baik
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1', s.cls)}>
      {s.label}
    </span>
  )
}

// ── Loan status badge ─────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  if (status === 'lost') return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
      <BookX size={10} /> Hilang
    </span>
  )
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
      <CheckCircle2 size={10} /> Dikembalikan
    </span>
  )
}

// ── Denda summary ─────────────────────────────────────────────────────────────

function FineSummary({ fines }) {
  if (!fines?.length) return <span className="text-xs text-slate-400">Tidak ada</span>

  const total  = fines.reduce((s, f) => s + (f.amount ?? 0), 0)
  const unpaid = fines.filter(f => f.status === 'unpaid').reduce((s, f) => s + (f.amount ?? 0), 0)

  return (
    <div>
      <p className="text-xs font-bold text-amber-700">{formatRupiah(total)}</p>
      {unpaid > 0 && (
        <p className="text-[10px] text-red-500 font-medium">Belum lunas: {formatRupiah(unpaid)}</p>
      )}
      {unpaid === 0 && (
        <p className="text-[10px] text-emerald-500 font-medium">Lunas ✓</p>
      )}
    </div>
  )
}

// ── Filter bar ────────────────────────────────────────────────────────────────

function FilterBar({ currentSearch, currentDate, currentDateFrom, currentDateTo, isPending, navigate }) {
  const [search,   setSearch]   = useState(currentSearch)
  const [date,     setDate]     = useState(currentDate)
  const [dateFrom, setDateFrom] = useState(currentDateFrom)
  const [dateTo,   setDateTo]   = useState(currentDateTo)
  const [showRange, setShowRange] = useState(!!(currentDateFrom || currentDateTo))

  const applyFilters = () => {
    if (showRange) {
      navigate({ search, dateFrom, dateTo, date: '' })
    } else {
      navigate({ search, date, dateFrom: '', dateTo: '' })
    }
  }

  const resetFilters = () => {
    setSearch(''); setDate(''); setDateFrom(''); setDateTo('')
    navigate({ search: '', date: today(), dateFrom: '', dateTo: '' })
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap gap-3">
        {/* Search */}
        <div className="relative min-w-48 flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && applyFilters()}
            placeholder="Cari nama atau judul buku…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-700 placeholder-slate-400 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100 transition-all"
          />
        </div>

        {/* Mode toggle */}
        <div className="flex rounded-xl border border-slate-200 overflow-hidden">
          <button
            onClick={() => { setShowRange(false); setDateFrom(''); setDateTo('') }}
            className={cn('px-3 py-2 text-xs font-medium transition-all', !showRange ? 'bg-violet-600 text-white' : 'bg-white text-slate-500 hover:bg-slate-50')}
          >
            Per Hari
          </button>
          <button
            onClick={() => { setShowRange(true); setDate('') }}
            className={cn('px-3 py-2 text-xs font-medium transition-all', showRange ? 'bg-violet-600 text-white' : 'bg-white text-slate-500 hover:bg-slate-50')}
          >
            Rentang
          </button>
        </div>

        {/* Date inputs */}
        {!showRange ? (
          <input
            type="date"
            value={date || today()}
            onChange={e => setDate(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100 transition-all"
          />
        ) : (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100 transition-all"
            />
            <span className="text-xs text-slate-400">s/d</span>
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              min={dateFrom}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100 transition-all"
            />
          </div>
        )}

        <button
          onClick={applyFilters}
          disabled={isPending}
          className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50 transition-all"
        >
          {isPending ? <Loader2 size={13} className="animate-spin" /> : <Filter size={13} />}
          Filter
        </button>

        <button
          onClick={resetFilters}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50 transition-all"
        >
          <X size={12} /> Reset
        </button>
      </div>
    </div>
  )
}

// ── Tabel riwayat ─────────────────────────────────────────────────────────────

function HistoryTable({ data }) {
  if (!data.length) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-sm">
        <RotateCcw size={36} className="text-slate-300" />
        <p className="text-sm font-semibold text-slate-500">Tidak ada data pengembalian</p>
        <p className="text-xs text-slate-400">Coba ubah filter tanggal atau kata kunci pencarian</p>
        <Link href="/admin/returns" className="mt-2 text-xs font-medium text-violet-600 hover:underline">
          Proses pengembalian baru →
        </Link>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50 text-left">
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Anggota</th>
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Buku</th>
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Tgl Kembali</th>
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Status</th>
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Kondisi</th>
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Denda</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {data.map(loan => (
              <tr key={loan.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-5 py-4">
                  <p className="font-semibold text-slate-800">{loan.members?.name}</p>
                  <p className="text-xs text-slate-400">{loan.members?.nim}</p>
                </td>
                <td className="px-5 py-4">
                  <p className="font-medium text-slate-700 max-w-[200px] truncate">{loan.books?.title}</p>
                  <p className="text-xs text-slate-400 truncate">{loan.books?.author}</p>
                </td>
                <td className="px-5 py-4">
                  <p className="text-slate-700">{formatDate(loan.return_date)}</p>
                  <p className="text-xs text-slate-400">Jatuh tempo {formatDate(loan.due_date)}</p>
                </td>
                <td className="px-5 py-4">
                  <StatusBadge status={loan.status} />
                </td>
                <td className="px-5 py-4">
                  <ConditionBadge condition={loan.book_condition} />
                </td>
                <td className="px-5 py-4">
                  <FineSummary fines={loan.fines} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden divide-y divide-slate-100">
        {data.map(loan => {
          const totalFine = (loan.fines ?? []).reduce((s, f) => s + (f.amount ?? 0), 0)
          const unpaidFine = (loan.fines ?? []).filter(f => f.status === 'unpaid').reduce((s, f) => s + (f.amount ?? 0), 0)
          return (
            <div key={loan.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-800">{loan.members?.name}</p>
                  <p className="text-xs text-slate-500">{loan.members?.nim}</p>
                  <p className="mt-1 text-sm font-medium text-slate-700 truncate">{loan.books?.title}</p>
                </div>
                <StatusBadge status={loan.status} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">{formatDate(loan.return_date)}</span>
                <ConditionBadge condition={loan.book_condition} />
                {totalFine > 0 && (
                  <span className={cn('text-xs font-bold', unpaidFine > 0 ? 'text-amber-700' : 'text-emerald-600')}>
                    {formatRupiah(totalFine)} {unpaidFine > 0 ? '(belum lunas)' : '(lunas)'}
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Pagination ────────────────────────────────────────────────────────────────

function Pagination({ page, totalPages, count, pageSize = 15, navigate }) {
  if (totalPages <= 1) return null
  const from = (page - 1) * pageSize + 1
  const to   = Math.min(page * pageSize, count)

  return (
    <div className="flex items-center justify-between">
      <p className="text-xs text-slate-500">
        Menampilkan {from}–{to} dari {count} data
      </p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => navigate({ page: page - 1 })}
          disabled={page <= 1}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          <ChevronLeft size={15} />
        </button>
        <span className="px-3 text-sm font-medium text-slate-700">{page} / {totalPages}</span>
        <button
          onClick={() => navigate({ page: page + 1 })}
          disabled={page >= totalPages}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function ReturnHistoryClient({
  initialData,
  initialCount,
  initialTotalPages,
  currentPage,
  currentSearch,
  currentDate,
  currentDateFrom,
  currentDateTo,
}) {
  const { navigate, isPending } = useFilterNav()

  // Summary stats dari data
  const totalFines  = initialData.reduce((s, l) => s + (l.fines ?? []).reduce((sf, f) => sf + (f.amount ?? 0), 0), 0)
  const lateReturns = initialData.filter(l => l.return_date > l.due_date).length
  const lostBooks   = initialData.filter(l => l.status === 'lost').length

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      {initialCount > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Total Kembali',   val: initialCount,  cls: 'text-violet-700', bg: 'bg-violet-50' },
            { label: 'Terlambat',        val: lateReturns,  cls: 'text-red-700',    bg: 'bg-red-50'    },
            { label: 'Buku Hilang',      val: lostBooks,    cls: 'text-slate-700',  bg: 'bg-slate-50'  },
            { label: 'Total Denda',      val: formatRupiah(totalFines) ?? 'Rp 0', cls: 'text-amber-700', bg: 'bg-amber-50', small: true },
          ].map(s => (
            <div key={s.label} className={cn('rounded-2xl border border-slate-200 p-4 shadow-sm', s.bg)}>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{s.label}</p>
              <p className={cn('mt-1 font-extrabold', s.cls, s.small ? 'text-lg' : 'text-2xl')}>{s.val}</p>
            </div>
          ))}
        </div>
      )}

      <FilterBar
        currentSearch={currentSearch}
        currentDate={currentDate}
        currentDateFrom={currentDateFrom}
        currentDateTo={currentDateTo}
        isPending={isPending}
        navigate={navigate}
      />

      <div className={cn('transition-opacity', isPending && 'opacity-50 pointer-events-none')}>
        <HistoryTable data={initialData} />
      </div>

      <Pagination
        page={currentPage}
        totalPages={initialTotalPages}
        count={initialCount}
        navigate={navigate}
      />
    </div>
  )
}
