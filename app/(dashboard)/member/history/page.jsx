// app/(dashboard)/member/history/page.jsx
// Riwayat Pinjam Anggota — SIPUS
// Server Component · URL: /member/history

import { requireMember }              from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import HistoryClient                  from './_components/HistoryClient'
import { History }                    from 'lucide-react'

export const metadata = { title: 'Riwayat Pinjam | SIPUS' }

async function getMemberLoans(userId) {
  const sb = createSupabaseServerClient()

  const { data: member } = await sb
    .from('members')
    .select('id')
    .eq('user_id', userId)
    .single()

  if (!member) return []

  const { data, error } = await sb
    .from('loans')
    .select(`
      id, loan_date, due_date, return_date, status, notes,
      books(id, title, author, cover_url),
      fines(id, amount, status, reason)
    `)
    .eq('member_id', member.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[getMemberLoans]', error.message)
    return []
  }
  return data ?? []
}

export default async function MemberHistoryPage({ searchParams }) {
  const { session } = await requireMember()
  const loans = await getMemberLoans(session.user.id)

  // status filter dari URL query param: ?status=active
  const initialFilter = searchParams?.status ?? 'all'

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <History size={24} className="text-blue-500" />
          Riwayat Pinjam
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Semua catatan peminjaman buku Kamu di perpustakaan.
        </p>
      </div>

      <HistoryClient loans={loans} initialFilter={initialFilter} />
    </div>
  )
}
