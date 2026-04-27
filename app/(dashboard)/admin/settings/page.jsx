// app/(dashboard)/admin/settings/page.jsx
// Halaman Pengaturan Sistem — Admin Only

import { requireAdmin }   from '@/lib/auth'
import { getAllSettings }  from '@/lib/actions/settings'
import { getCategories }  from '@/lib/actions/settings'
import SettingsClient     from './_components/SettingsClient'

export const metadata = {
  title: 'Pengaturan Sistem | SIPUS',
}

export default async function SettingsPage() {
  // Guard: hanya admin
  const { user } = await requireAdmin()

  // Prefetch data di server
  const [settingsResult, categoriesResult] = await Promise.all([
    getAllSettings(),
    getCategories(),
  ])

  return (
    <SettingsClient
      initialSettings={settingsResult}
      initialCategories={categoriesResult.data ?? []}
      currentUserId={user.id}
    />
  )
}
