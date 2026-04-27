'use client'

// app/(dashboard)/member/history/_components/HistoryClient.jsx
// Client Component — filter tab & tabel riwayat pinjam

import { useState, useMemo } from 'react'
import { formatDate, formatCurrency } from '@/lib/utils'
import { BookOpen, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { differenceInDays, parseISO } from 'date-fns'

// ─── Status badge ────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    active:   { label: 'Dipinjam',      cls: 'bg-blue-100 text-blue-700' },
    returned: { label: 'Dikembalikan',  cls: 'bg-green-100 text-green-700' },
    overdue:  { label: 'Terlambat',     cls: 'bg-red-100 text-red-700' },
    lost:     { label: 'Hilang',        cls: 'bg-gray-100 text-gray-600' },
  }
  const cfg = map[status] ?? { label: status, cls: 'bg-gray-100 text-gray-600' }
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${cfg.cls}`}>
      {cfg.label}
    </span>
  )
}

// ─── Filter tabs ─────────────────────────────────────────────────────────────
const TABS = [
  { value: 'all',      label: 'Semua' },
  { value: 'active',   label: 'Aktif' },
  { value: 'returned', label: 'Selesai' },
  { value: 'overdue',  label: 'Terlambat' },
]

const PAGE_SIZE = 10

export default function HistoryClient({ loans, initialFilter = 'all' }) {
  const [filter, setFilter]   = useState(initialFilter)
  const [search, setSearch]   = useState('')
  const [page, setPage]       = useState(1)

  // ── Filter & search ──────────────────────────────────────
  const filtered = useMemo(() => {
    let result = loans

    if (filter !== 'all') {
      result = result.filter(l => {
        if (filter === 'overdue') return l.status === 'overdue' || (l.status === 'active' && l.due_date && parseISO(l.due_date) < new Date())
        return l.status === filter
      })
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(l =>
        l.books?.title?.toLowerCase().includes(q) ||
        l.books?.author?.toLowerCase().includes(q)
      )
    }

    return result
  }, [loans, filter, search])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const handleTab = (val) => { setFilter(val); setPage(1) }
  const handleSearch = (e) => { setSearch(e.target.value); setPage(1) }

  return (
    <div className="space-y-5">
      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Cari judul atau pengarang..."
          value={search}
          onChange={handleSearch}
          className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-lg w-fit">
        {TABS.map(tab => (
          <button
            key={tab.value}
            onClick={() => handleTab(tab.value)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
              filter === tab.value
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Total */}
      <p className="text-sm text-gray-500">{filtered.length} catatan ditemukan</p>

      {/* Tabel */}
      {paginated.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-xl border border-dashed border-gray-200">
          <BookOpen size={32} className="mx-auto text-gray-300 mb-2" />
          <p className="text-gray-500 text-sm">Tidak ada data untuk filter ini.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">Buku</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">Tgl Pinjam</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">Tgl Kembali</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide">Denda</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginated.map(loan => {
                const overdueDays = loan.status === 'returned' && loan.due_date && loan.return_date
                  ? Math.max(0, differenceInDays(parseISO(loan.return_date), parseISO(loan.due_date)))
                  : 0
                const fineAmt = loan.fines?.[0]?.amount ?? null

                return (
                  <tr key={loan.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-11 rounded bg-gradient-to-br from-blue-400 to-blue-600 flex-shrink-0 flex items-center justify-center overflow-hidden">
                          {loan.books?.cover_url
                            ? <img src={loan.books.cover_url} alt="" className="w-full h-full object-cover" />
                            : <BookOpen size={14} className="text-white" />
                          }
                        </div>
                        <div>
                          <p className="font-medium text-gray-800 line-clamp-1">{loan.books?.title ?? '-'}</p>
                          <p className="text-xs text-gray-400">{loan.books?.author ?? '-'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDate(loan.loan_date)}</td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {loan.return_date
                        ? formatDate(loan.return_date)
                        : <span className="text-gray-400 italic">Belum kembali</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={loan.status} />
                    </td>
                    <td className="px-4 py-3">
                      {fineAmt != null
                        ? <span className={`text-xs font-semibold ${loan.fines[0].status === 'paid' ? 'text-green-600' : 'text-red-600'}`}>
                            {formatCurrency(fineAmt)}
                            {loan.fines[0].status === 'paid' && <span className="ml-1 text-green-500">✓</span>}
                          </span>
                        : <span className="text-gray-400 text-xs">-</span>
                      }
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Halaman {page} dari {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
