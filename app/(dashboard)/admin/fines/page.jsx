// app/(dashboard)/admin/fines/page.jsx
// Halaman Daftar Denda — Server Component

import { Suspense }                          from 'react'
import { requireStaff }                      from '@/lib/auth'
import { getFines, getFineStats }            from '@/lib/actions/fines'
import FinesClient                           from './_components/FinesClient'
import { Banknote }                          from 'lucide-react'

export const metadata = { title: 'Denda | SIPUS' }
export const dynamic  = 'force-dynamic'

export default async function FinesPage({ searchParams }) {
  await requireStaff()

  const page   = Math.max(1, parseInt(searchParams?.page   ?? '1'))
  const search = searchParams?.search ?? ''
  const status = searchParams?.status ?? 'unpaid'

  const [result, stats] = await Promise.all([
    getFines({ status, search, page, pageSize: 12 }),
    getFineStats(),
  ])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100">
            <Banknote size={16} className="text-amber-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 font-display">Denda</h1>
        </div>
        <p className="text-sm text-slate-500">
          {stats.unpaidCount > 0
            ? <><span className="font-semibold text-red-600">{stats.unpaidCount} denda belum lunas</span> · </>
            : 'Semua denda telah dilunasi · '
          }
          {stats.paidCount} sudah lunas
        </p>
      </div>

      <Suspense fallback={<div className="h-96 rounded-xl bg-white animate-pulse" />}>
        <FinesClient
          initialFines      = {result.data}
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
