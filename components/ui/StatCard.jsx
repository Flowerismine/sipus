// components/ui/StatCard.jsx
// Kartu statistik reusable untuk dashboard SIPUS

import Link from 'next/link'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'

const COLOR_MAP = {
  blue:    { bg: 'bg-blue-50',    icon: 'bg-blue-500',    text: 'text-blue-700',    ring: 'ring-blue-100',    badge: 'text-blue-600'    },
  indigo:  { bg: 'bg-indigo-50',  icon: 'bg-indigo-500',  text: 'text-indigo-700',  ring: 'ring-indigo-100',  badge: 'text-indigo-600'  },
  emerald: { bg: 'bg-emerald-50', icon: 'bg-emerald-500', text: 'text-emerald-700', ring: 'ring-emerald-100', badge: 'text-emerald-600' },
  violet:  { bg: 'bg-violet-50',  icon: 'bg-violet-500',  text: 'text-violet-700',  ring: 'ring-violet-100',  badge: 'text-violet-600'  },
  orange:  { bg: 'bg-orange-50',  icon: 'bg-orange-500',  text: 'text-orange-700',  ring: 'ring-orange-100',  badge: 'text-orange-600'  },
  red:     { bg: 'bg-red-50',     icon: 'bg-red-500',     text: 'text-red-700',     ring: 'ring-red-100',     badge: 'text-red-600'     },
  amber:   { bg: 'bg-amber-50',   icon: 'bg-amber-500',   text: 'text-amber-700',   ring: 'ring-amber-100',   badge: 'text-amber-600'   },
  cyan:    { bg: 'bg-cyan-50',    icon: 'bg-cyan-500',    text: 'text-cyan-700',    ring: 'ring-cyan-100',    badge: 'text-cyan-600'    },
}

/**
 * StatCard — kartu metrik untuk dashboard
 *
 * @param {{
 *   label: string,
 *   value: string|number,
 *   sub?: string,
 *   icon: React.ElementType,
 *   color?: keyof COLOR_MAP,
 *   trend?: 'up'|'down'|'flat',
 *   trendLabel?: string,
 *   href?: string,
 *   alert?: boolean,
 *   alertMsg?: string,
 * }} props
 */
export default function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  color = 'blue',
  trend,
  trendLabel,
  href,
  alert = false,
  alertMsg = 'Perlu perhatian',
}) {
  const c = COLOR_MAP[color] ?? COLOR_MAP.blue

  const content = (
    <div className={cn(
      'group relative overflow-hidden rounded-2xl bg-white p-5 ring-1 transition-all duration-200',
      href ? 'cursor-pointer hover:shadow-md hover:ring-slate-200' : '',
      alert ? 'ring-orange-200' : c.ring,
    )}>
      {/* Dekorasi sudut */}
      <div className={cn(
        'absolute -right-4 -top-4 h-20 w-20 rounded-full opacity-[0.06] transition-transform duration-300',
        c.icon,
        href && 'group-hover:scale-110',
      )} />

      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 truncate">
            {label}
          </p>
          <p className={cn('mt-1.5 text-2xl font-bold font-display truncate', c.text)}>
            {value}
          </p>

          {/* Sub text atau trend */}
          <div className="mt-1.5 flex items-center gap-2 flex-wrap">
            {sub && <p className="text-xs text-slate-400">{sub}</p>}

            {trend && trendLabel && (
              <span className={cn(
                'inline-flex items-center gap-1 text-[11px] font-semibold rounded-full px-1.5 py-0.5',
                trend === 'up'   && 'text-emerald-600 bg-emerald-50',
                trend === 'down' && 'text-red-500 bg-red-50',
                trend === 'flat' && 'text-slate-400 bg-slate-50',
              )}>
                {trend === 'up'   && <TrendingUp   size={10} />}
                {trend === 'down' && <TrendingDown  size={10} />}
                {trend === 'flat' && <Minus         size={10} />}
                {trendLabel}
              </span>
            )}
          </div>

          {alert && (
            <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-orange-600">
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-orange-500" />
              {alertMsg}
            </div>
          )}
        </div>

        {/* Icon */}
        {Icon && (
          <div className={cn(
            'flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl shadow-sm transition-transform duration-200',
            c.icon,
            href && 'group-hover:scale-105',
          )}>
            <Icon size={20} className="text-white" />
          </div>
        )}
      </div>
    </div>
  )

  if (href) {
    return <Link href={href}>{content}</Link>
  }

  return content
}
