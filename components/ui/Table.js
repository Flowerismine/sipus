'use client'
// components/ui/Table.js — Reusable sortable table

import { useState } from 'react'
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * @param {{
 *   columns: { key: string, label: string, sortable?: boolean, className?: string, render?: (row) => React.ReactNode }[],
 *   data: object[],
 *   onSort?: (key: string, order: 'asc'|'desc') => void,
 *   sortKey?: string,
 *   sortOrder?: 'asc'|'desc',
 *   loading?: boolean,
 *   emptyMessage?: string,
 * }} props
 */
export default function Table({
  columns,
  data,
  onSort,
  sortKey,
  sortOrder = 'asc',
  loading = false,
  emptyMessage = 'Tidak ada data',
  className,
}) {
  const handleSort = (col) => {
    if (!col.sortable || !onSort) return
    const newOrder = sortKey === col.key && sortOrder === 'asc' ? 'desc' : 'asc'
    onSort(col.key, newOrder)
  }

  return (
    <div className={cn('table-container', className)}>
      <table className="table">
        <thead>
          <tr>
            {columns.map(col => (
              <th
                key={col.key}
                onClick={() => handleSort(col)}
                className={cn(
                  col.sortable && onSort && 'cursor-pointer select-none hover:bg-gray-100 transition-colors',
                  col.className
                )}
              >
                <span className="flex items-center gap-1.5">
                  {col.label}
                  {col.sortable && onSort && (
                    <span className="text-gray-300">
                      {sortKey === col.key
                        ? sortOrder === 'asc'
                          ? <ChevronUp size={13} className="text-primary-500" />
                          : <ChevronDown size={13} className="text-primary-500" />
                        : <ChevronsUpDown size={13} />
                      }
                    </span>
                  )}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="animate-pulse">
                {columns.map(col => (
                  <td key={col.key}>
                    <div className="h-4 bg-gray-100 rounded w-3/4" />
                  </td>
                ))}
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="text-center text-gray-400 py-12 text-sm">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr key={row.id || i}>
                {columns.map(col => (
                  <td key={col.key} className={col.className}>
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
