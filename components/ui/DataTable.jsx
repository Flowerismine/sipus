'use client'

// components/ui/DataTable.jsx
// Tabel data reusable untuk SIPUS — mendukung empty state, loading, dan klik baris

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { Inbox, Loader2 } from 'lucide-react'

/**
 * DataTable — tabel data generik yang dapat dipakai ulang
 *
 * @param {{
 *   columns: Array<{ key: string, label: string, align?: 'left'|'center'|'right', width?: string }>,
 *   data: Array<Record<string, any>>,
 *   renderCell?: (row: object, column: object) => React.ReactNode,
 *   loading?: boolean,
 *   emptyMessage?: string,
 *   emptyIcon?: React.ElementType,
 *   rowHref?: (row: object) => string,
 *   className?: string,
 *   stickyHeader?: boolean,
 *   compact?: boolean,
 * }} props
 */
export default function DataTable({
  columns = [],
  data = [],
  renderCell,
  loading = false,
  emptyMessage = 'Tidak ada data untuk ditampilkan',
  emptyIcon: EmptyIcon = Inbox,
  rowHref,
  className,
  stickyHeader = false,
  compact = false,
}) {
  const cellPad = compact ? 'px-4 py-2.5' : 'px-5 py-3.5'

  return (
    <div className={cn('overflow-hidden rounded-xl border border-slate-200 bg-white', className)}>
      <div className="overflow-x-auto">
        <table className="min-w-full">
          {/* ── Head ────────────────────────────────────── */}
          <thead className={cn('bg-slate-50 border-b border-slate-200', stickyHeader && 'sticky top-0 z-10')}>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  style={col.width ? { width: col.width } : undefined}
                  className={cn(
                    cellPad,
                    'text-[11px] font-semibold uppercase tracking-widest text-slate-500',
                    col.align === 'center' && 'text-center',
                    col.align === 'right'  && 'text-right',
                    !col.align             && 'text-left',
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          {/* ── Body ────────────────────────────────────── */}
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              /* Loading state */
              <tr>
                <td colSpan={columns.length} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <Loader2 size={24} className="animate-spin" />
                    <p className="text-sm">Memuat data…</p>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              /* Empty state */
              <tr>
                <td colSpan={columns.length} className="py-16 text-center">
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <EmptyIcon size={32} strokeWidth={1.5} />
                    <p className="text-sm">{emptyMessage}</p>
                  </div>
                </td>
              </tr>
            ) : (
              /* Data rows */
              data.map((row, i) => {
                const rowContent = (
                  <tr
                    key={row.id ?? i}
                    className={cn(
                      'transition-colors duration-100',
                      rowHref ? 'cursor-pointer hover:bg-blue-50/40' : 'hover:bg-slate-50/60',
                    )}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          cellPad,
                          'text-sm text-slate-700 whitespace-nowrap',
                          col.align === 'center' && 'text-center',
                          col.align === 'right'  && 'text-right',
                        )}
                      >
                        {renderCell
                          ? renderCell(row, col)
                          : (row[col.key] ?? <span className="text-slate-300">—</span>)
                        }
                      </td>
                    ))}
                  </tr>
                )

                if (rowHref) {
                  return (
                    <tr key={row.id ?? i}>
                      {/* Trick: gunakan <a> di dalam <tr> tidak valid HTML, jadi pakai onClick */}
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={cn(
                            cellPad,
                            'text-sm text-slate-700 whitespace-nowrap cursor-pointer',
                            col.align === 'center' && 'text-center',
                            col.align === 'right'  && 'text-right',
                          )}
                          onClick={() => {
                            const href = rowHref(row)
                            if (href) window.location.href = href
                          }}
                        >
                          {renderCell ? renderCell(row, col) : (row[col.key] ?? '—')}
                        </td>
                      ))}
                    </tr>
                  )
                }

                return rowContent
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Helper: Badge status ──────────────────────────────────────────────────────
// Ekspor terpisah agar bisa dipakai di page lain tanpa import DataTable

const STATUS_STYLES = {
  active:    'bg-blue-50    text-blue-700    ring-blue-200',
  returned:  'bg-emerald-50 text-emerald-700 ring-emerald-200',
  overdue:   'bg-red-50     text-red-700     ring-red-200',
  pending:   'bg-amber-50   text-amber-700   ring-amber-200',
  ready:     'bg-cyan-50    text-cyan-700    ring-cyan-200',
  cancelled: 'bg-slate-100  text-slate-500   ring-slate-200',
  unpaid:    'bg-red-50     text-red-700     ring-red-200',
  paid:      'bg-emerald-50 text-emerald-700 ring-emerald-200',
  waived:    'bg-slate-100  text-slate-500   ring-slate-200',
}

const STATUS_LABELS = {
  active:    'Dipinjam',
  returned:  'Dikembalikan',
  overdue:   'Terlambat',
  pending:   'Menunggu',
  ready:     'Siap Diambil',
  cancelled: 'Dibatalkan',
  unpaid:    'Belum Lunas',
  paid:      'Lunas',
  waived:    'Dihapuskan',
}

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-500 ring-slate-200'
  const label = STATUS_LABELS[status] ?? status
  return (
    <span className={cn(
      'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1',
      style,
    )}>
      {label}
    </span>
  )
}
