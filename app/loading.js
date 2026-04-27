// app/loading.js — Root loading UI (digunakan Next.js secara otomatis)
import { Library } from 'lucide-react'

export default function RootLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 shadow-lg">
            <Library size={26} className="text-white" />
          </div>
          {/* Spinning ring */}
          <div className="absolute -inset-1 rounded-2xl border-2 border-primary-200 border-t-primary-600 animate-spin" />
        </div>
        <p className="text-sm font-medium text-gray-500 animate-pulse">Memuat SIPUS...</p>
      </div>
    </div>
  )
}
