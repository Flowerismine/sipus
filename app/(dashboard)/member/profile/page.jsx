// app/(dashboard)/member/profile/page.jsx
// Profil Anggota — SIPUS
// Server Component · URL: /member/profile

import { requireMember }              from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import ProfileClient                  from './_components/ProfileClient'
import { UserCircle }                 from 'lucide-react'

export const metadata = { title: 'Profil Saya | SIPUS' }

async function getMemberProfile(userId) {
  const sb = createSupabaseServerClient()
  const { data } = await sb
    .from('members')
    .select('id, name, nim, email, phone, address, status, member_since')
    .eq('user_id', userId)
    .single()
  return data ?? null
}

export default async function MemberProfilePage() {
  const { session } = await requireMember()
  const member = await getMemberProfile(session.user.id)
  const email  = session.user.email ?? ''

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <UserCircle size={24} className="text-blue-500" />
          Profil Saya
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Informasi akun dan keanggotaan perpustakaanmu.
        </p>
      </div>

      <ProfileClient member={member} email={email} />
    </div>
  )
}
