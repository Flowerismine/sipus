import { cn } from '@/lib/utils'
import {
  LOAN_STATUS, LOAN_STATUS_LABELS,
  FINE_STATUS, FINE_STATUS_LABELS,
  MEMBER_STATUS, MEMBER_STATUS_LABELS,
  RESERVATION_STATUS, RESERVATION_STATUS_LABELS,
} from '@/lib/constants'

const colorMap = {
  blue:   'bg-blue-100 text-blue-700 ring-blue-200',
  green:  'bg-green-100 text-green-700 ring-green-200',
  red:    'bg-red-100 text-red-700 ring-red-200',
  yellow: 'bg-yellow-100 text-yellow-700 ring-yellow-200',
  gray:   'bg-gray-100 text-gray-600 ring-gray-200',
  orange: 'bg-orange-100 text-orange-700 ring-orange-200',
  purple: 'bg-purple-100 text-purple-700 ring-purple-200',
}

export function Badge({ color = 'gray', children, dot = false, className }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full',
      'text-xs font-medium ring-1',
      colorMap[color] || colorMap.gray,
      className
    )}>
      {dot && (
        <span className={cn(
          'h-1.5 w-1.5 rounded-full flex-shrink-0',
          color === 'blue'   && 'bg-blue-500',
          color === 'green'  && 'bg-green-500',
          color === 'red'    && 'bg-red-500',
          color === 'yellow' && 'bg-yellow-500',
          color === 'gray'   && 'bg-gray-400',
          color === 'orange' && 'bg-orange-500',
          color === 'purple' && 'bg-purple-500',
        )} />
      )}
      {children}
    </span>
  )
}

// ── Domain-specific badges ──────────────────────────────────

export function LoanStatusBadge({ status }) {
  const colorByStatus = {
    [LOAN_STATUS.ACTIVE]:   'blue',
    [LOAN_STATUS.RETURNED]: 'green',
    [LOAN_STATUS.OVERDUE]:  'red',
    [LOAN_STATUS.LOST]:     'gray',
  }
  return (
    <Badge color={colorByStatus[status] || 'gray'} dot>
      {LOAN_STATUS_LABELS[status] || status}
    </Badge>
  )
}

export function FineStatusBadge({ status }) {
  const colorByStatus = {
    [FINE_STATUS.UNPAID]: 'red',
    [FINE_STATUS.PAID]:   'green',
    [FINE_STATUS.WAIVED]: 'gray',
  }
  return (
    <Badge color={colorByStatus[status] || 'gray'} dot>
      {FINE_STATUS_LABELS[status] || status}
    </Badge>
  )
}

export function MemberStatusBadge({ status }) {
  const colorByStatus = {
    [MEMBER_STATUS.ACTIVE]:    'green',
    [MEMBER_STATUS.INACTIVE]:  'gray',
    [MEMBER_STATUS.BLOCKED]:   'red',
    [MEMBER_STATUS.SUSPENDED]: 'orange',
    [MEMBER_STATUS.EXPIRED]:   'yellow',
  }
  return (
    <Badge color={colorByStatus[status] || 'gray'} dot>
      {MEMBER_STATUS_LABELS[status] || status}
    </Badge>
  )
}

export function ReservationStatusBadge({ status }) {
  const colorByStatus = {
    [RESERVATION_STATUS.PENDING]:   'yellow',
    [RESERVATION_STATUS.READY]:     'blue',
    [RESERVATION_STATUS.FULFILLED]: 'green',
    [RESERVATION_STATUS.CANCELLED]: 'gray',
    [RESERVATION_STATUS.EXPIRED]:   'red',
  }
  return (
    <Badge color={colorByStatus[status] || 'gray'} dot>
      {RESERVATION_STATUS_LABELS[status] || status}
    </Badge>
  )
}

export function StockBadge({ stock, total }) {
  const color = stock === 0 ? 'red' : stock <= 2 ? 'yellow' : 'green'
  return (
    <Badge color={color}>
      {stock}/{total} tersedia
    </Badge>
  )
}
