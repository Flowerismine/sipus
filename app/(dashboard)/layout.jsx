// app/(dashboard)/layout.jsx
// Layout utama dashboard SIPUS
// Server Component — ambil session di server, serahkan UI ke client

import { requireAuth } from '@/lib/auth'
import DashboardShell from '@/components/layout/DashboardShell'

export default async function DashboardLayout({ children }) {
  const { session, role } = await requireAuth()

  return (
    <DashboardShell user={session.user} role={role}>
      {children}
    </DashboardShell>
  )
}
