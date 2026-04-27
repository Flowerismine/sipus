'use server'

// lib/actions/reports.js
// Server Actions modul Laporan & Statistik
// Akses: admin & librarian (requireStaff)

import { createSupabaseServerClient } from '@/lib/supabase-server'
import { requireStaff }               from '@/lib/auth'

function supabase() {
  return createSupabaseServerClient()
}

// ── getLoanStats ───────────────────────────────────────────────────────────────
/**
 * Statistik ringkasan peminjaman untuk periode tertentu.
 * @param {string} startDate  - Format: 'YYYY-MM-DD'
 * @param {string} endDate    - Format: 'YYYY-MM-DD'
 */
export async function getLoanStats(startDate, endDate) {
  await requireStaff()
  const sb = supabase()

  const [{ data: loans, error: lError }, { data: fines, error: fError }] = await Promise.all([
    sb
      .from('loans')
      .select('id, loan_date, due_date, return_date, status')
      .gte('loan_date', startDate)
      .lte('loan_date', endDate),
    sb
      .from('fines')
      .select('amount, status, created_at')
      .gte('created_at', startDate + 'T00:00:00')
      .lte('created_at', endDate + 'T23:59:59'),
  ])

  if (lError) return { error: lError.message }
  if (fError) return { error: fError.message }

  const totalLoans    = loans.length
  const returned      = loans.filter(l => l.status === 'returned')
  const onTime        = returned.filter(l => l.return_date <= l.due_date)
  const late          = returned.filter(l => l.return_date > l.due_date)
  const overdue       = loans.filter(
    l => l.status === 'overdue' ||
         (l.status === 'active' && l.due_date < new Date().toISOString().split('T')[0])
  )

  const totalFinesAmount  = fines?.reduce((s, f) => s + f.amount, 0) ?? 0
  const paidFinesAmount   = fines?.filter(f => f.status === 'paid').reduce((s, f) => s + f.amount, 0) ?? 0

  return {
    data: {
      total:     totalLoans,
      returned:  returned.length,
      onTime:    onTime.length,
      late:      late.length,
      overdue:   overdue.length,
      totalFines: totalFinesAmount,
      paidFines:  paidFinesAmount,
    },
  }
}

// ── getDailyLoans ─────────────────────────────────────────────────────────────
/**
 * Jumlah peminjaman per hari untuk N hari terakhir.
 * Digunakan untuk line chart.
 * @param {number} days  - 7 atau 30
 */
export async function getDailyLoans(days = 30) {
  await requireStaff()
  const sb = supabase()

  const startDate = new Date()
  startDate.setDate(startDate.getDate() - days + 1)
  const startStr = startDate.toISOString().split('T')[0]

  const { data, error } = await sb
    .from('loans')
    .select('loan_date')
    .gte('loan_date', startStr)
    .order('loan_date', { ascending: true })

  if (error) return { error: error.message }

  // Buat peta hari (fill 0 untuk hari tanpa transaksi)
  const dayMap = {}
  for (let i = 0; i < days; i++) {
    const d = new Date(startDate)
    d.setDate(startDate.getDate() + i)
    dayMap[d.toISOString().split('T')[0]] = 0
  }
  data?.forEach(l => {
    if (l.loan_date in dayMap) dayMap[l.loan_date]++
  })

  return {
    data: Object.entries(dayMap).map(([date, count]) => ({
      date,
      label: new Date(date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
      count,
    })),
  }
}

// ── getPopularBooks ───────────────────────────────────────────────────────────
/**
 * Top N buku paling banyak dipinjam (semua waktu).
 * Digunakan untuk bar chart dan tabel.
 * @param {number} limit - default 10
 */
export async function getPopularBooks(limit = 10) {
  await requireStaff()
  const sb = supabase()

  const { data, error } = await sb
    .from('loans')
    .select('book_id, books(id, title, author, cover_url, book_categories(name))')
    .not('book_id', 'is', null)

  if (error) return { error: error.message }

  const bookMap = {}
  data?.forEach(l => {
    if (!l.book_id) return
    if (!bookMap[l.book_id]) {
      bookMap[l.book_id] = {
        id:       l.book_id,
        title:    l.books?.title    ?? 'Unknown',
        author:   l.books?.author   ?? '-',
        coverUrl: l.books?.cover_url ?? null,
        category: l.books?.book_categories?.name ?? 'Tanpa Kategori',
        count:    0,
      }
    }
    bookMap[l.book_id].count++
  })

  return {
    data: Object.values(bookMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, limit),
  }
}

// ── getCategoryDistribution ───────────────────────────────────────────────────
/**
 * Distribusi peminjaman per kategori (semua waktu).
 * Digunakan untuk pie chart.
 */
export async function getCategoryDistribution() {
  await requireStaff()
  const sb = supabase()

  const { data, error } = await sb
    .from('loans')
    .select('books(book_categories(name))')

  if (error) return { error: error.message }

  const catMap = {}
  data?.forEach(l => {
    const name = l.books?.book_categories?.name ?? 'Tanpa Kategori'
    catMap[name] = (catMap[name] ?? 0) + 1
  })

  return {
    data: Object.entries(catMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value),
  }
}

// ── getMonthlyFines ───────────────────────────────────────────────────────────
/**
 * Total denda per bulan untuk N bulan terakhir.
 * Digunakan untuk bar chart denda.
 * @param {number} months - default 12
 */
export async function getMonthlyFines(months = 12) {
  await requireStaff()
  const sb = supabase()

  const startDate = new Date()
  startDate.setMonth(startDate.getMonth() - months + 1)
  startDate.setDate(1)

  const { data, error } = await sb
    .from('fines')
    .select('amount, status, created_at')
    .gte('created_at', startDate.toISOString())
    .order('created_at', { ascending: true })

  if (error) return { error: error.message }

  // Init bulan
  const monthMap = {}
  for (let i = 0; i < months; i++) {
    const d = new Date()
    d.setMonth(d.getMonth() - (months - 1 - i))
    const key = d.toISOString().slice(0, 7)
    monthMap[key] = { total: 0, paid: 0, unpaid: 0 }
  }

  data?.forEach(f => {
    const key = f.created_at.slice(0, 7)
    if (monthMap[key]) {
      monthMap[key].total += f.amount
      if (f.status === 'paid') monthMap[key].paid  += f.amount
      else                     monthMap[key].unpaid += f.amount
    }
  })

  return {
    data: Object.entries(monthMap).map(([month, v]) => ({
      month,
      label: new Date(month + '-01').toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }),
      ...v,
    })),
  }
}

// ── getActiveMembers ──────────────────────────────────────────────────────────
/**
 * Anggota paling aktif berdasarkan total peminjaman.
 * @param {number} limit - default 10
 */
export async function getActiveMembers(limit = 10) {
  await requireStaff()
  const sb = supabase()

  const { data, error } = await sb
    .from('loans')
    .select('member_id, members(id, name, nim, email, status, photo_url)')
    .not('member_id', 'is', null)

  if (error) return { error: error.message }

  const memberMap = {}
  data?.forEach(l => {
    if (!l.member_id) return
    if (!memberMap[l.member_id]) {
      memberMap[l.member_id] = {
        id:       l.member_id,
        name:     l.members?.name     ?? '-',
        nim:      l.members?.nim      ?? '-',
        email:    l.members?.email    ?? '-',
        status:   l.members?.status   ?? '-',
        photoUrl: l.members?.photo_url ?? null,
        count:    0,
      }
    }
    memberMap[l.member_id].count++
  })

  return {
    data: Object.values(memberMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, limit),
  }
}

// ── getOverdueLoans ───────────────────────────────────────────────────────────
/**
 * Semua peminjaman yang saat ini overdue / terlambat.
 */
export async function getOverdueLoans() {
  await requireStaff()
  const sb = supabase()

  const today = new Date().toISOString().split('T')[0]

  const { data, error } = await sb
    .from('loans')
    .select(`
      id, loan_date, due_date, status,
      members(name, nim, email),
      books(title, author)
    `)
    .or(`status.eq.overdue,and(status.eq.active,due_date.lt.${today})`)
    .order('due_date', { ascending: true })

  if (error) return { error: error.message }

  // Hitung hari keterlambatan
  return {
    data: (data ?? []).map(l => ({
      ...l,
      daysOverdue: Math.max(
        0,
        Math.floor((Date.now() - new Date(l.due_date)) / 86_400_000)
      ),
    })),
  }
}

// ── getUnpaidFinesTotal ───────────────────────────────────────────────────────
/**
 * Total jumlah denda belum dibayar (seluruh sistem).
 */
export async function getUnpaidFinesTotal() {
  await requireStaff()
  const sb = supabase()

  const { data, error } = await sb
    .from('fines')
    .select('amount')
    .eq('status', 'unpaid')

  if (error) return { error: error.message, total: 0 }

  return { total: data?.reduce((s, f) => s + f.amount, 0) ?? 0 }
}

// ── getNeverBorrowedBooks ─────────────────────────────────────────────────────
/**
 * Buku-buku yang belum pernah dipinjam sama sekali.
 */
export async function getNeverBorrowedBooks() {
  await requireStaff()
  const sb = supabase()

  // Ambil semua book_id yang pernah ada di loans
  const { data: loanedRows } = await sb
    .from('loans')
    .select('book_id')

  const borrowedIds = [...new Set((loanedRows ?? []).map(l => l.book_id).filter(Boolean))]

  let query = sb
    .from('books')
    .select('id, title, author, year, book_categories(name), rack_location, total_stock, stock')
    .order('title', { ascending: true })
    .limit(50)

  // Filter buku yang belum pernah ada di tabel loans
  if (borrowedIds.length > 0) {
    query = query.not('id', 'in', `(${borrowedIds.join(',')})`)
  }

  const { data, error } = await query

  if (error) return { error: error.message }
  return { data: data ?? [] }
}

// ── exportLoansData ───────────────────────────────────────────────────────────
/**
 * Ambil data peminjaman untuk export CSV.
 * @param {string} startDate  - Format: 'YYYY-MM-DD'
 * @param {string} endDate    - Format: 'YYYY-MM-DD'
 */
export async function exportLoansData(startDate, endDate) {
  await requireStaff()
  const sb = supabase()

  const { data, error } = await sb
    .from('loans')
    .select(`
      id, loan_date, due_date, return_date, status, notes, created_at,
      members(name, nim, email, phone),
      books(title, author, isbn)
    `)
    .gte('loan_date', startDate)
    .lte('loan_date', endDate)
    .order('loan_date', { ascending: false })

  if (error) return { error: error.message }
  return { data: data ?? [] }
}
