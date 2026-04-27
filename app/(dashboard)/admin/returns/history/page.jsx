// app/(dashboard)/admin/returns/history/page.jsx
// Riwayat Pengembalian — Server Component

import { Suspense }           from 'react'
import Link                   from 'next/link'
import { requireStaff }       from '@/lib/auth'
import { getReturnHistory }   from '@/lib/actions/returns'
import ReturnHistoryClient    from '../_components/ReturnHistoryClient'
import { ArrowLeft, History } from 'lucide-react'

export const metadata = { title: 'Riwayat Pengembalian | SIPUS' }
export const dynamic  = 'force-dynamic'

export default async function ReturnHistoryPage({ searchParams }) {
  await requireStaff()

  const page     = Math.max(1, parseInt(searchParams?.page     ?? '1'))
  const search   = searchParams?.search   ?? ''
  const date     = searchParams?.date     ?? ''    // "YYYY-MM-DD"
  const dateFrom = searchParams?.dateFrom ?? ''
  const dateTo   = searchParams?.dateTo   ?? ''

  const result = await getReturnHistory({
    date:     date     || undefined,
    dateFrom: dateFrom || undefined,
    dateTo:   dateTo   || undefined,
    search,
    page,
    pageSize: 15,
  })

  // Label periode
  const today = new Date().toISOString().split('T')[0]
  const isToday = !date && !dateFrom && !dateTo || date === today

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Link
              href="/admin/returns"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all"
            >
              <ArrowLeft size={15} />
            </Link>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100">
              <History size={16} className="text-violet-600" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 font-display">Riwayat Pengembalian</h1>
          </div>
          <p className="ml-16 text-sm text-slate-500">
            {isToday
              ? `${result.count} pengembalian hari ini`
              : `${result.count} pengembalian ditemukan`}
          </p>
        </div>
      </div>

      <Suspense fallback={<div className="h-96 rounded-xl bg-white animate-pulse" />}>
        <ReturnHistoryClient
          initialData       = {result.data}
          initialCount      = {result.count}
          initialTotalPages = {result.totalPages}
          currentPage       = {page}
          currentSearch     = {search}
          currentDate       = {date}
          currentDateFrom   = {dateFrom}
          currentDateTo     = {dateTo}
        />
      </Suspense>
    </div>
  )
}
