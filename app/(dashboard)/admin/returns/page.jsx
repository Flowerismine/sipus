// app/(dashboard)/admin/returns/page.jsx
// Halaman Pengembalian Buku — Server Component

import { Suspense }          from 'react'
import { requireStaff }      from '@/lib/auth'
import { getReturnStats }    from '@/lib/actions/returns'
import ReturnsClient         from './_components/ReturnsClient'
import { RotateCcw }         from 'lucide-react'

export const metadata = { title: 'Pengembalian | SIPUS' }
export const dynamic  = 'force-dynamic'

export default async function ReturnsPage() {
  await requireStaff()
  const stats = await getReturnStats()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100">
            <RotateCcw size={16} className="text-emerald-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 font-display">Pengembalian Buku</h1>
        </div>
        <p className="text-sm text-slate-500">
          {stats.returnedToday} dikembalikan hari ini
          {stats.lateReturnToday > 0 && (
            <> · <span className="font-medium text-red-500">{stats.lateReturnToday} terlambat</span></>
          )}
          {stats.totalUnpaidFines > 0 && (
            <> · <span className="font-medium text-amber-600">Rp {stats.totalUnpaidFines.toLocaleString('id-ID')} denda belum lunas</span></>
          )}
        </p>
      </div>

      <Suspense fallback={<div className="h-96 rounded-xl bg-white animate-pulse" />}>
        <ReturnsClient />
      </Suspense>
    </div>
  )
}
