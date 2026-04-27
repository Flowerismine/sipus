// app/api/cron/reservations-expiry/route.js
// Cron: tandai reservasi yang sudah melewati expires_at sebagai 'expired'
// Schedule: setiap hari jam 01:05 UTC (5 menit setelah loans-overdue)

import { NextResponse }                from 'next/server'
import { checkExpiredReservations }    from '@/lib/actions/reservations'

export async function GET(request) {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  const isVercelCron  = request.headers.get('x-vercel-cron') === '1'
  const hasValidToken = cronSecret && authHeader === `Bearer ${cronSecret}`

  if (!isVercelCron && !hasValidToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { count: expired, error } = await checkExpiredReservations()

  if (error) {
    return NextResponse.json({ success: false, error }, { status: 500 })
  }

  return NextResponse.json({
    success:   true,
    expired,
    message:   `${expired} reservasi ditandai expired.`,
    timestamp: new Date().toISOString(),
  })
}
