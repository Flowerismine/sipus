'use client'
import { useEffect } from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import Link from 'next/link'

export default function Error({ error, reset }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <div className="flex h-[60vh] flex-col items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 mb-4">
          <AlertTriangle size={24} className="text-red-500" />
        </div>
        <h2 className="text-base font-semibold text-gray-900 mb-1">Terjadi Kesalahan</h2>
        <p className="text-sm text-gray-500 mb-6">
          {error?.message || 'Halaman tidak dapat dimuat. Silakan coba lagi.'}
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            <RefreshCw size={14} /> Coba Lagi
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Home size={14} /> Beranda
          </Link>
        </div>
      </div>
    </div>
  )
}
