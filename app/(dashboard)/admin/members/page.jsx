// app/(dashboard)/admin/members/page.jsx
// Halaman Manajemen Anggota — Server Component
// Akses: admin & librarian

import { Suspense }       from 'react'
import { requireStaff }   from '@/lib/auth'
import { getMembers }     from '@/lib/actions/members'
import MembersClient      from './_components/MembersClient'
import { Users }          from 'lucide-react'

export const metadata = { title: 'Manajemen Anggota | SIPUS' }
export const dynamic   = 'force-dynamic'

export default async function MembersPage({ searchParams }) {
  await requireStaff()

  const page   = Math.max(1, parseInt(searchParams?.page   ?? '1'))
  const search = searchParams?.search ?? ''
  const status = searchParams?.status ?? 'all'

  const result = await getMembers({ search, status, page, pageSize: 10 })

  // Hitung ringkasan per status (fetch semua tanpa filter untuk counter)
  const [allRes, aktifRes, blokirRes] = await Promise.all([
    getMembers({ pageSize: 1 }),
    getMembers({ status: 'active',    pageSize: 1 }),
    getMembers({ status: 'blocked', pageSize: 1 }),
  ])

  const summary = {
    total:    allRes.count,
    aktif:    aktifRes.count,
    diblokir: blokirRes.count,
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100">
            <Users size={16} className="text-emerald-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 font-display">
            Manajemen Anggota
          </h1>
        </div>
        <p className="text-sm text-slate-500">
          {summary.total.toLocaleString('id-ID')} anggota terdaftar ·{' '}
          {summary.aktif.toLocaleString('id-ID')} aktif ·{' '}
          {summary.diblokir > 0 && (
            <span className="text-red-500 font-medium">
              {summary.diblokir} diblokir
            </span>
          )}
        </p>
      </div>

      {/* Client layer */}
      <Suspense fallback={<div className="h-96 rounded-xl bg-white animate-pulse" />}>
        <MembersClient
          initialMembers    = {result.data}
          initialCount      = {result.count}
          initialTotalPages = {result.totalPages}
          currentPage       = {page}
          currentSearch     = {search}
          currentStatus     = {status}
          summary           = {summary}
        />
      </Suspense>
    </div>
  )
}
