import { redirect } from 'next/navigation'
// Legacy route — redirect ke halaman admin yang benar
export default function LegacyPage() {
  redirect('/admin/members')
}
