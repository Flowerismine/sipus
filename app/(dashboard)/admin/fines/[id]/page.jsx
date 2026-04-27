// app/(dashboard)/admin/fines/[id]/page.jsx
// Halaman Detail Denda — Server Component

import Link               from 'next/link'
import { notFound }       from 'next/navigation'
import { requireStaff }   from '@/lib/auth'
import { getFineById }    from '@/lib/actions/fines'
import FineDetailClient   from '../_components/FineDetailClient'
import { ArrowLeft, Banknote } from 'lucide-react'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  const { fine } = await getFineById(params.id)
  if (!fine) return { title: 'Denda | SIPUS' }
  return { title: `Denda ${fine.members?.name ?? ''} | SIPUS` }
}

export default async function FineDetailPage({ params }) {
  await requireStaff()

  const { fine, error } = await getFineById(params.id)
  if (!fine || error) notFound()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/admin/fines"
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all"
        >
          <ArrowLeft size={15} />
        </Link>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100">
          <Banknote size={16} className="text-amber-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 font-display">Detail Denda</h1>
          <p className="text-xs text-slate-500">{fine.members?.name} · {fine.members?.nim}</p>
        </div>
      </div>

      <FineDetailClient fine={fine} />
    </div>
  )
}
