'use client'
import { useEffect } from 'react'
import { AlertTriangle, RefreshCw, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function BooksError({ error, reset }) {
  useEffect(() => {
    console.error('[Books Error]', error)
  }, [error])

  return (
    <div className="flex h-[60vh] flex-col items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 mb-4">
          <AlertTriangle size={22} className="text-red-500" />
        </div>
        <h2 className="text-base font-semibold text-gray-900 mb-1">Gagal memuat data buku</h2>
        <p className="text-sm text-gray-500 mb-5">
          {error?.message || 'Terjadi kesalahan. Silakan coba lagi.'}
        </p>
        <div className="flex gap-3 justify-center">
          <button onClick={reset} className="btn-primary text-sm">
            <RefreshCw size={14} /> Coba Lagi
          </button>
          <Link href="/admin" className="btn-secondary text-sm">
            <ArrowLeft size={14} /> Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
