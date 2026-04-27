// app/(dashboard)/admin/reservations/page.jsx
// Halaman Manajemen Reservasi Buku — Server Component

import { Suspense }                            from 'react'
import { requireStaff }                        from '@/lib/auth'
import { getReservations, getReservationStats } from '@/lib/actions/reservations'
import ReservationsClient                       from './_components/ReservationsClient'
import { CalendarCheck }                        from 'lucide-react'

export const metadata = { title: 'Reservasi | SIPUS' }
export const dynamic  = 'force-dynamic'

export default async function AdminReservationsPage({ searchParams }) {
  await requireStaff()

  const page   = Math.max(1, parseInt(searchParams?.page   ?? '1'))
  const search = searchParams?.search ?? ''
  const status = searchParams?.status ?? 'pending'

  const [result, stats] = await Promise.all([
    getReservations({ status, search, page, pageSize: 15 }),
    getReservationStats(),
  ])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100">
            <CalendarCheck size={16} className="text-violet-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 font-display">Reservasi Buku</h1>
        </div>
        <p className="text-sm text-slate-500">
          {stats.waiting > 0
            ? <><span className="font-semibold text-violet-700">{stats.waiting} menunggu</span> · </>
            : 'Tidak ada yang menunggu · '
          }
          <span className="text-amber-600 font-medium">{stats.ready} siap diambil</span>
        </p>
      </div>

      <Suspense fallback={<div className="h-96 rounded-xl bg-white animate-pulse" />}>
        <ReservationsClient
          initialData       = {result.data}
          initialCount      = {result.count}
          initialTotalPages = {result.totalPages}
          currentPage       = {page}
          currentSearch     = {search}
          currentStatus     = {status}
          stats             = {stats}
        />
      </Suspense>
    </div>
  )
}
