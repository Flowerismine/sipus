// app/not-found.js
import Link from 'next/link'
import { Library, Home, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 px-4">
      {/* Decoration */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-primary-200/30 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-indigo-200/30 blur-3xl" />
      </div>

      <div className="relative text-center max-w-md">
        {/* Icon */}
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-white shadow-lg border border-gray-100 mb-6">
          <Library size={36} className="text-primary-400" />
        </div>

        {/* Error code */}
        <p className="text-8xl font-black text-primary-100 select-none leading-none mb-2">404</p>

        <h1 className="text-2xl font-bold text-gray-900 font-display mb-2">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-gray-500 text-sm leading-relaxed mb-8">
          Maaf, halaman yang Anda cari tidak ada atau telah dipindahkan.
          Mungkin URL yang dimasukkan salah?
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/dashboard" className="btn-primary">
            <Home size={16} />
            Ke Dashboard
          </Link>
          <button onClick={() => window.history.back()} className="btn-secondary">
            <ArrowLeft size={16} />
            Kembali
          </button>
        </div>
      </div>
    </div>
  )
}
