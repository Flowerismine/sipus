'use client'

// components/ui/Input.js
import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

// ── Text / Email / Number / Date Input ───────────────────────
export const Input = forwardRef(function Input(
  { label, error, hint, required, className, id, ...props },
  ref
) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="label">
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={cn('input', error && 'input-error', className)}
        aria-invalid={!!error}
        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
        {...props}
      />
      {hint && !error && (
        <p id={`${inputId}-hint`} className="mt-1 text-xs text-gray-400">{hint}</p>
      )}
      {error && (
        <p id={`${inputId}-error`} className="error-text" role="alert">{error}</p>
      )}
    </div>
  )
})

// ── Textarea ─────────────────────────────────────────────────
export const Textarea = forwardRef(function Textarea(
  { label, error, hint, required, rows = 3, className, id, ...props },
  ref
) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="label">
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        className={cn('input resize-none', error && 'input-error', className)}
        {...props}
      />
      {hint && !error && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
      {error && <p className="error-text" role="alert">{error}</p>}
    </div>
  )
})

// ── Select ───────────────────────────────────────────────────
export const Select = forwardRef(function Select(
  { label, error, hint, required, children, className, id, ...props },
  ref
) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="label">
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={inputId}
        className={cn('input', error && 'input-error', className)}
        {...props}
      >
        {children}
      </select>
      {hint && !error && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
      {error && <p className="error-text" role="alert">{error}</p>}
    </div>
  )
})

// ── Search Input ─────────────────────────────────────────────
import { Search, X } from 'lucide-react'

export function SearchInput({ value, onChange, onClear, placeholder = 'Cari...', className }) {
  return (
    <div className={cn('relative', className)}>
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="input pl-9 pr-8"
      />
      {value && (
        <button
          onClick={onClear}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100"
          aria-label="Hapus pencarian"
        >
          <X size={12} />
        </button>
      )}
    </div>
  )
}

// ── Checkbox ─────────────────────────────────────────────────
export const Checkbox = forwardRef(function Checkbox(
  { label, error, className, id, ...props },
  ref
) {
  const inputId = id || `checkbox-${Math.random().toString(36).slice(2)}`
  return (
    <div className="flex items-center gap-2">
      <input
        ref={ref}
        type="checkbox"
        id={inputId}
        className={cn(
          'h-4 w-4 rounded border-gray-300 text-primary-600',
          'focus:ring-primary-500 cursor-pointer',
          className
        )}
        {...props}
      />
      {label && (
        <label htmlFor={inputId} className="text-sm text-gray-700 cursor-pointer select-none">
          {label}
        </label>
      )}
      {error && <p className="error-text ml-1">{error}</p>}
    </div>
  )
})
