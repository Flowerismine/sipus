'use client'
// app/(dashboard)/error.js — Error boundary khusus halaman dashboard

import { useEffect } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

export default function DashboardError({ error, reset }) {
  useEffect(() => {
    console.error('[Dashboard Error]', error)
  }, [error])

  return (
    <div className="flex h-[60vh] flex-col items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 mb-4">
          <AlertTriangle size={22} className="text-red-500" />
        </div>
        <h2 className="text-base font-semibold text-gray-900 mb-1">Gagal memuat halaman</h2>
        <p className="text-sm text-gray-500 mb-5">
          {error?.message || 'Terjadi kesalahan saat memuat konten. Silakan coba lagi.'}
        </p>
        <button onClick={reset} className="btn-primary">
          <RefreshCw size={14} />
          Muat Ulang
        </button>
      </div>
    </div>
  )
}
