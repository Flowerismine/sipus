// app/(dashboard)/admin/loans/page.jsx
// Halaman Daftar Peminjaman — Server Component

import { Suspense }                    from 'react'
import { requireStaff }                from '@/lib/auth'
import { getLoans, getLoanStats }      from '@/lib/actions/loans'
import LoansClient                     from './_components/LoansClient'
import { BookMarked }                  from 'lucide-react'

export const metadata = { title: 'Peminjaman | SIPUS' }
export const dynamic  = 'force-dynamic'

export default async function LoansPage({ searchParams }) {
  await requireStaff()

  const page   = Math.max(1, parseInt(searchParams?.page   ?? '1'))
  const search = searchParams?.search ?? ''
  const status = searchParams?.status ?? 'all'

  const [result, stats] = await Promise.all([
    getLoans({ search, status, page, pageSize: 12 }),
    getLoanStats(),
  ])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
            <BookMarked size={16} className="text-blue-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 font-display">Peminjaman Buku</h1>
        </div>
        <p className="text-sm text-slate-500">
          {stats.active} aktif · {stats.overdue > 0 && (
            <span className="font-medium text-red-500">{stats.overdue} terlambat · </span>
          )}
          {stats.all.toLocaleString('id-ID')} total transaksi
        </p>
      </div>

      <Suspense fallback={<div className="h-96 rounded-xl bg-white animate-pulse" />}>
        <LoansClient
          initialLoans      = {result.data}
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
