'use client'
// components/ui/EmptyState.jsx
// Komponen empty state yang dapat digunakan di semua halaman

import { cn } from '@/lib/utils'
import {
  BookOpen,
  Users,
  FileText,
  Search,
  Inbox,
  BookMarked,
  DollarSign,
  BarChart2,
} from 'lucide-react'

const PRESET_ICONS = {
  books: BookOpen,
  members: Users,
  loans: FileText,
  fines: DollarSign,
  reservations: BookMarked,
  reports: BarChart2,
  search: Search,
  default: Inbox,
}

/**
 * EmptyState — tampil saat tabel/list tidak punya data
 *
 * @param {{
 *   icon?: React.ElementType | keyof typeof PRESET_ICONS,
 *   title?: string,
 *   description?: string,
 *   action?: React.ReactNode,
 *   className?: string,
 *   compact?: boolean,
 * }} props
 */
export default function EmptyState({
  icon,
  title = 'Tidak ada data',
  description = 'Belum ada data untuk ditampilkan saat ini.',
  action,
  className,
  compact = false,
}) {
  // Support string preset atau komponen langsung
  const Icon =
    typeof icon === 'string'
      ? (PRESET_ICONS[icon] ?? PRESET_ICONS.default)
      : icon ?? PRESET_ICONS.default

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'py-10 px-4' : 'py-16 px-6',
        className,
      )}
    >
      <div
        className={cn(
          'inline-flex items-center justify-center rounded-2xl bg-gray-100 mb-4',
          compact ? 'h-12 w-12' : 'h-16 w-16',
        )}
      >
        <Icon
          className={cn('text-gray-400', compact ? 'h-6 w-6' : 'h-8 w-8')}
          strokeWidth={1.5}
        />
      </div>

      <h3
        className={cn(
          'font-semibold text-gray-700 mb-1',
          compact ? 'text-sm' : 'text-base',
        )}
      >
        {title}
      </h3>

      {description && (
        <p
          className={cn(
            'text-gray-500 max-w-xs leading-relaxed',
            compact ? 'text-xs' : 'text-sm',
          )}
        >
          {description}
        </p>
      )}

      {action && <div className={cn('mt-5', compact && 'mt-4')}>{action}</div>}
    </div>
  )
}
