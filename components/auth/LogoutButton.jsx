'use client'

// components/auth/LogoutButton.jsx
// Tombol logout yang bisa digunakan di mana saja
// Mendukung variant: default, ghost, minimal, danger

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import toast from 'react-hot-toast'

/**
 * @param {Object}  props
 * @param {'default'|'ghost'|'minimal'|'danger'} props.variant
 * @param {boolean} props.showIcon     - Tampilkan ikon (default: true)
 * @param {boolean} props.showLabel    - Tampilkan label teks (default: true)
 * @param {string}  props.label        - Override label (default: 'Keluar')
 * @param {string}  props.className    - Class tambahan
 * @param {Function} props.onLogout    - Callback setelah logout berhasil
 */
export default function LogoutButton({
  variant   = 'default',
  showIcon  = true,
  showLabel = true,
  label     = 'Keluar',
  className = '',
  onLogout,
}) {
  const router  = useRouter()
  const [loading, setLoading] = useState(false)

  const handleLogout = async () => {
    if (loading) return
    setLoading(true)

    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error

      toast.success('Berhasil keluar. Sampai jumpa!')

      if (onLogout) onLogout()
      router.push('/login')
      router.refresh()
    } catch (err) {
      console.error('[LogoutButton] Gagal logout:', err)
      toast.error('Gagal keluar. Silakan coba lagi.')
      setLoading(false)
    }
  }

  // ── Variant styles ──────────────────────────────────────────
  const variants = {
    default: `
      flex items-center gap-2 rounded-lg border border-gray-200 bg-white
      px-3 py-2 text-sm font-medium text-gray-700
      hover:border-red-200 hover:bg-red-50 hover:text-red-600
      transition-colors focus:outline-none focus:ring-2 focus:ring-red-300
    `,
    ghost: `
      flex items-center gap-2 rounded-lg
      px-3 py-2 text-sm font-medium text-gray-600
      hover:bg-gray-100 hover:text-red-600
      transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300
    `,
    minimal: `
      flex items-center gap-1.5 text-sm font-medium text-gray-500
      hover:text-red-500 transition-colors focus:outline-none
    `,
    danger: `
      flex items-center gap-2 rounded-lg bg-red-600
      px-3 py-2 text-sm font-medium text-white
      hover:bg-red-700 active:bg-red-800
      transition-colors focus:outline-none focus:ring-2 focus:ring-red-400
    `,
  }

  const baseClass = variants[variant] ?? variants.default

  return (
    <button
      onClick={handleLogout}
      disabled={loading}
      title="Keluar dari SIPUS"
      className={`${baseClass} disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {loading ? (
        <>
          <svg
            className="h-4 w-4 animate-spin"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              className="opacity-25"
              cx="12" cy="12" r="10"
              stroke="currentColor" strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          {showLabel && <span>Keluar...</span>}
        </>
      ) : (
        <>
          {showIcon && <LogOut size={16} />}
          {showLabel && <span>{label}</span>}
        </>
      )}
    </button>
  )
}
