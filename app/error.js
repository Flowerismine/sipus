'use client'
// app/error.js — Global error boundary (Client Component wajib)

import { useEffect } from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import Link from 'next/link'

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    // Log ke error tracking service (Sentry, dll) jika ada
    console.error('[SIPUS Error]', error)
  }, [error])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <div className="text-center max-w-md">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 mb-5">
          <AlertTriangle size={30} className="text-red-500" />
        </div>

        <h1 className="text-xl font-bold text-gray-900 font-display mb-2">
          Terjadi Kesalahan
        </h1>
        <p className="text-sm text-gray-500 leading-relaxed mb-2">
          Aplikasi mengalami kesalahan yang tidak terduga.
        </p>
        {process.env.NODE_ENV === 'development' && error?.message && (
          <pre className="mt-2 mb-4 text-left text-xs bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 overflow-x-auto">
            {error.message}
          </pre>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
          <button onClick={reset} className="btn-primary">
            <RefreshCw size={15} />
            Coba Lagi
          </button>
          <Link href="/dashboard" className="btn-secondary">
            <Home size={15} />
            Ke Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
