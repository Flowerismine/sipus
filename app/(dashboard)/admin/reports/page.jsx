// app/(dashboard)/admin/reports/page.jsx
// Modul Laporan & Statistik — Server Component
// Akses: admin & librarian

import { requireStaff }          from '@/lib/auth'
import {
  getLoanStats,
  getDailyLoans,
  getPopularBooks,
  getCategoryDistribution,
  getMonthlyFines,
  getActiveMembers,
  getOverdueLoans,
  getNeverBorrowedBooks,
} from '@/lib/actions/reports'
import ReportsClient from './_components/ReportsClient'

export const metadata = { title: 'Laporan — SIPUS' }

// Default: bulan ini
function getThisMonthRange() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  return {
    startDate: start.toISOString().split('T')[0],
    endDate:   now.toISOString().split('T')[0],
  }
}

export default async function ReportsPage() {
  await requireStaff()

  const { startDate, endDate } = getThisMonthRange()

  const [
    statsResult,
    dailyLoansResult,
    popularBooksResult,
    categoryResult,
    monthlyFinesResult,
    activeMembersResult,
    overdueResult,
    neverBorrowedResult,
  ] = await Promise.all([
    getLoanStats(startDate, endDate),
    getDailyLoans(30),
    getPopularBooks(10),
    getCategoryDistribution(),
    getMonthlyFines(12),
    getActiveMembers(10),
    getOverdueLoans(),
    getNeverBorrowedBooks(),
  ])

  const initialData = {
    stats:         statsResult.data   ?? null,
    dailyLoans:    dailyLoansResult.data    ?? [],
    popularBooks:  popularBooksResult.data  ?? [],
    categories:    categoryResult.data      ?? [],
    monthlyFines:  monthlyFinesResult.data  ?? [],
    activeMembers: activeMembersResult.data ?? [],
    overdueLoans:  overdueResult.data       ?? [],
    neverBorrowed: neverBorrowedResult.data ?? [],
    period:        { startDate, endDate },
  }

  return <ReportsClient initialData={initialData} />
}
