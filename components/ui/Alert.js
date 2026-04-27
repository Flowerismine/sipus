'use client'

// components/ui/Alert.js
import { cn } from '@/lib/utils'
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react'

const variants = {
  info:    { icon: Info,          bg: 'bg-blue-50',   border: 'border-blue-200',  text: 'text-blue-800',  icon_cls: 'text-blue-500' },
  success: { icon: CheckCircle2,  bg: 'bg-green-50',  border: 'border-green-200', text: 'text-green-800', icon_cls: 'text-green-500' },
  warning: { icon: AlertTriangle, bg: 'bg-amber-50',  border: 'border-amber-200', text: 'text-amber-800', icon_cls: 'text-amber-500' },
  error:   { icon: AlertCircle,   bg: 'bg-red-50',    border: 'border-red-200',   text: 'text-red-800',   icon_cls: 'text-red-500' },
}

/**
 * Alert / banner komponen
 * @param {{ variant, title, children, dismissible, onDismiss, className }} props
 */
export default function Alert({
  variant = 'info',
  title,
  children,
  dismissible = false,
  onDismiss,
  className,
}) {
  const v = variants[variant] || variants.info
  const Icon = v.icon

  return (
    <div className={cn(
      'flex gap-3 rounded-xl border p-4',
      v.bg, v.border, className
    )} role="alert">
      <Icon size={18} className={cn('flex-shrink-0 mt-0.5', v.icon_cls)} />
      <div className="flex-1 min-w-0">
        {title && (
          <p className={cn('text-sm font-semibold leading-tight mb-1', v.text)}>{title}</p>
        )}
        {children && (
          <div className={cn('text-sm leading-relaxed', v.text)}>{children}</div>
        )}
      </div>
      {dismissible && onDismiss && (
        <button
          onClick={onDismiss}
          className={cn('flex-shrink-0 flex h-5 w-5 items-center justify-center rounded hover:opacity-70 transition-opacity', v.text)}
          aria-label="Tutup"
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}
