// app/api/cron/loans-overdue/route.js
// Route handler untuk update otomatis status overdue
//
// Panggil via:
//   - Vercel Cron Jobs (vercel.json)
//   - External cron (curl -H "Authorization: Bearer TOKEN" URL)
//   - Manual dari halaman admin
//
// Setup Vercel Cron (vercel.json):
// {
//   "crons": [{
//     "path": "/api/cron/loans-overdue",
//     "schedule": "0 1 * * *"   ← setiap hari jam 01:00 UTC
//   }]
// }

import { NextResponse }         from 'next/server'
import { updateOverdueLoans }   from '@/lib/actions/loans'

export async function GET(request) {
  // Guard: hanya izinkan Vercel Cron atau request dengan secret token
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  const isVercelCron = request.headers.get('x-vercel-cron') === '1'
  const hasValidToken = cronSecret && authHeader === `Bearer ${cronSecret}`

  if (!isVercelCron && !hasValidToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { updated, error } = await updateOverdueLoans()

  if (error) {
    return NextResponse.json({ success: false, error }, { status: 500 })
  }

  return NextResponse.json({
    success: true,
    updated,
    message: `${updated} peminjaman ditandai overdue.`,
    timestamp: new Date().toISOString(),
  })
}
