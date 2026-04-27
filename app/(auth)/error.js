'use client'
import { useEffect } from 'react'

export default function Error({ error, reset }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="text-center max-w-sm">
        <p className="text-sm text-red-600 mb-4">
          {error?.message || 'Terjadi kesalahan. Silakan muat ulang halaman.'}
        </p>
        <button
          onClick={reset}
          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
        >
          Coba Lagi
        </button>
      </div>
    </div>
  )
}
