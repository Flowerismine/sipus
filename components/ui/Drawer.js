'use client'
// components/ui/Drawer.js — Slide-in panel dari kanan (untuk mobile & filter panel)

import { useEffect } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function Drawer({
  isOpen,
  onClose,
  title,
  description,
  children,
  side = 'right',     // 'right' | 'left'
  size = 'md',        // 'sm' | 'md' | 'lg' | 'full'
}) {
  const sizeClasses = { sm: 'max-w-xs', md: 'max-w-md', lg: 'max-w-lg', full: 'max-w-full' }
  const slideIn  = side === 'right' ? 'translate-x-0'   : '-translate-x-0'
  const slideOut = side === 'right' ? 'translate-x-full' : '-translate-x-full'

  useEffect(() => {
    if (!isOpen) return
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300',
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={onClose}
        aria-hidden
      />

      {/* Panel */}
      <div
        className={cn(
          'fixed inset-y-0 z-50 flex flex-col bg-white shadow-2xl',
          'transition-transform duration-300 ease-in-out',
          sizeClasses[size],
          'w-full',
          side === 'right' ? 'right-0' : 'left-0',
          isOpen ? slideIn : slideOut
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {/* Header */}
        <div className="flex flex-shrink-0 items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            {title && <h2 className="text-base font-semibold text-gray-900 font-display">{title}</h2>}
            {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {children}
        </div>
      </div>
    </>
  )
}
