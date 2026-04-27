import { redirect } from 'next/navigation'
// Middleware sudah redirect /dashboard/member → /member
// tapi buat explicit redirect sebagai fallback
export default function LegacyMemberDashboard() {
  redirect('/member')
}
