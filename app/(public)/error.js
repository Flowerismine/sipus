'use client'
import { useEffect } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

export default function Error({ error, reset }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 mb-4">
          <AlertTriangle size={24} className="text-amber-500" />
        </div>
        <h2 className="text-lg font-semibold text-gray-900 mb-1">Halaman Tidak Tersedia</h2>
        <p className="text-sm text-gray-500 mb-6">
          {error?.message || 'Gagal memuat halaman. Silakan coba lagi.'}
        </p>
        <button
          onClick={reset}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-colors"
        >
          <RefreshCw size={14} /> Muat Ulang
        </button>
      </div>
    </div>
  )
}
