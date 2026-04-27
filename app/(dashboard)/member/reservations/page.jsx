// app/(dashboard)/member/reservations/page.jsx
// Halaman Reservasi Saya — khusus member
// URL: /member/reservations

import { requireMember }                from '@/lib/auth'
import { createSupabaseServerClient }   from '@/lib/supabase-server'
import { getMemberReservations }        from '@/lib/actions/reservations'
import { Suspense }                     from 'react'
import MemberReservationsClient         from './_components/MemberReservationsClient'
import { CalendarCheck }                from 'lucide-react'

export const metadata = { title: 'Reservasi Saya | SIPUS' }
export const dynamic  = 'force-dynamic'

async function getMemberId(userId) {
  const sb = createSupabaseServerClient()
  const { data } = await sb
    .from('members')
    .select('id, name, nim')
    .eq('user_id', userId)
    .single()
  return data
}

export default async function MemberReservationsPage() {
  const { session } = await requireMember()

  const member = await getMemberId(session.user.id)
  if (!member) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <CalendarCheck size={36} className="mb-3 opacity-30" />
        <p className="text-sm">Data anggota tidak ditemukan.</p>
      </div>
    )
  }

  const { data: reservations } = await getMemberReservations(member.id)

  // Hitung posisi antrian per buku dari data yang sudah ada
  // (queue_number sudah di-set oleh DB)
  const active = reservations.filter(r => ['pending', 'ready'].includes(r.status))
  const done   = reservations.filter(r => !['pending', 'ready'].includes(r.status))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100">
            <CalendarCheck size={16} className="text-violet-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 font-display">Reservasi Saya</h1>
        </div>
        <p className="text-sm text-slate-500">
          {active.length > 0
            ? <><span className="font-semibold text-violet-700">{active.length} aktif</span> · </>
            : 'Tidak ada reservasi aktif · '
          }
          {done.length} selesai / dibatalkan
        </p>
      </div>

      <Suspense fallback={<div className="h-64 rounded-xl bg-white animate-pulse" />}>
        <MemberReservationsClient
          reservations = {reservations}
          memberId     = {member.id}
        />
      </Suspense>
    </div>
  )
}
