// app/(dashboard)/admin/page.jsx
// Halaman Overview / Dashboard utama untuk Admin & Librarian
// URL: /admin  (di bawah route group (dashboard))

import { requireStaff }             from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { formatDateShort, formatCurrency, timeAgo } from '@/lib/utils'
import {
  BookOpen, Users, BookMarked, AlertTriangle,
  Clock, TrendingUp, ArrowRight, Plus, RotateCcw,
  FileBarChart,
} from 'lucide-react'
import Link   from 'next/link'
import StatCard    from '@/components/ui/StatCard'
import DataTable, { StatusBadge } from '@/components/ui/DataTable'

export const metadata = { title: 'Dashboard | SIPUS' }

// ── Data fetcher ──────────────────────────────────────────────────────────────

async function getDashboardData() {
  const supabase = createSupabaseServerClient()

  const today = new Date().toISOString().split('T')[0]

  const [
    booksRes, membersRes, activeLoansRes, overdueLoansRes,
    unpaidFinesRes, reservationsRes,
    recentLoansRes, dueTodayRes,
  ] = await Promise.all([
    // Stats
    supabase.from('books').select('id', { count: 'exact', head: true }),
    supabase.from('members').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('loans').select('id', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('loans').select('id', { count: 'exact', head: true }).eq('status', 'overdue'),
    supabase.from('fines').select('amount').eq('status', 'unpaid'),
    supabase.from('reservations').select('id', { count: 'exact', head: true })
      .in('status', ['pending', 'ready']),

    // Tabel: 5 Peminjaman Terbaru
    supabase.from('loans')
      .select(`
        id, status, loan_date, due_date,
        members(name, nim),
        books(title, author)
      `)
      .order('loan_date', { ascending: false })
      .limit(5),

    // Tabel: Jatuh Tempo Hari Ini
    supabase.from('loans')
      .select(`
        id, status, due_date,
        members(name, nim),
        books(title)
      `)
      .eq('due_date', today)
      .in('status', ['active', 'overdue'])
      .order('due_date', { ascending: true })
      .limit(10),
  ])

  const totalUnpaidFines = (unpaidFinesRes.data ?? []).reduce(
    (sum, f) => sum + (f.amount ?? 0), 0,
  )

  return {
    stats: {
      totalBooks:         booksRes.count        ?? 0,
      activeMembers:      membersRes.count       ?? 0,
      activeLoans:        activeLoansRes.count   ?? 0,
      overdueLoans:       overdueLoansRes.count  ?? 0,
      totalUnpaidFines,
      activeReservations: reservationsRes.count  ?? 0,
    },
    recentLoans: recentLoansRes.data ?? [],
    dueToday:    dueTodayRes.data    ?? [],
  }
}

// ── Komponen tabel peminjaman terbaru ─────────────────────────────────────────

const LOAN_COLUMNS = [
  { key: 'member',   label: 'Anggota'     },
  { key: 'book',     label: 'Judul Buku'  },
  { key: 'loanDate', label: 'Tgl Pinjam'  },
  { key: 'dueDate',  label: 'Jatuh Tempo' },
  { key: 'status',   label: 'Status', align: 'center' },
]

function renderLoanCell(row, col) {
  switch (col.key) {
    case 'member':
      return (
        <div>
          <p className="font-medium text-slate-800">{row.members?.name ?? '—'}</p>
          <p className="text-xs text-slate-400">{row.members?.nim ?? ''}</p>
        </div>
      )
    case 'book':
      return (
        <div className="max-w-[200px]">
          <p className="font-medium text-slate-800 truncate">{row.books?.title ?? '—'}</p>
          <p className="text-xs text-slate-400 truncate">{row.books?.author ?? ''}</p>
        </div>
      )
    case 'loanDate':
      return <span className="text-slate-600">{formatDateShort(row.loan_date)}</span>
    case 'dueDate':
      return <span className="text-slate-600">{formatDateShort(row.due_date)}</span>
    case 'status':
      return <StatusBadge status={row.status} />
    default:
      return row[col.key]
  }
}

// ── Komponen tabel jatuh tempo ────────────────────────────────────────────────

const DUE_COLUMNS = [
  { key: 'member', label: 'Anggota'     },
  { key: 'book',   label: 'Judul Buku'  },
  { key: 'due',    label: 'Jatuh Tempo' },
  { key: 'status', label: 'Status', align: 'center' },
  { key: 'action', label: '',       align: 'right'  },
]

function renderDueCell(row, col) {
  switch (col.key) {
    case 'member':
      return (
        <div>
          <p className="font-medium text-slate-800">{row.members?.name ?? '—'}</p>
          <p className="text-xs text-slate-400">{row.members?.nim ?? ''}</p>
        </div>
      )
    case 'book':
      return (
        <p className="max-w-[180px] truncate font-medium text-slate-800">
          {row.books?.title ?? '—'}
        </p>
      )
    case 'due':
      return <span className="font-medium text-orange-600">{formatDateShort(row.due_date)}</span>
    case 'status':
      return <StatusBadge status={row.status} />
    case 'action':
      return (
        <Link
          href={`/admin/loans/${row.id}`}
          className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
        >
          Detail →
        </Link>
      )
    default:
      return row[col.key]
  }
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function AdminDashboardPage() {
  const { session, role } = await requireStaff()
  const { stats, recentLoans, dueToday } = await getDashboardData()

  const name    = session.user.user_metadata?.name ?? session.user.email?.split('@')[0] ?? 'Staff'
  const isAdmin = role === 'admin'

  const now = new Date()
  const timeGreeting =
    now.getHours() < 11 ? 'Selamat pagi' :
    now.getHours() < 15 ? 'Selamat siang' :
    now.getHours() < 18 ? 'Selamat sore'  : 'Selamat malam'

  const dateLabel = now.toLocaleDateString('id-ID', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })

  // ── Stat cards config ──────────────────────────────────────
  const statCards = [
    {
      label: 'Total Buku',
      value: stats.totalBooks.toLocaleString('id'),
      sub:   'judul dalam koleksi',
      icon:  BookOpen,
      color: 'blue',
      href:  '/admin/books',
      trend: 'up',
      trendLabel: 'aktif',
    },
    {
      label: 'Anggota Aktif',
      value: stats.activeMembers.toLocaleString('id'),
      sub:   'anggota terdaftar',
      icon:  Users,
      color: 'emerald',
      href:  '/admin/members',
    },
    {
      label: 'Sedang Dipinjam',
      value: stats.activeLoans.toLocaleString('id'),
      sub:   'buku beredar',
      icon:  BookMarked,
      color: 'violet',
      href:  '/admin/loans',
    },
    {
      label: 'Terlambat',
      value: stats.overdueLoans.toLocaleString('id'),
      sub:   'perlu tindakan',
      icon:  Clock,
      color: stats.overdueLoans > 0 ? 'orange' : 'cyan',
      href:  '/admin/loans?status=overdue',
      alert: stats.overdueLoans > 0,
      alertMsg: `${stats.overdueLoans} item melewati jatuh tempo`,
    },
    {
      label: 'Denda Belum Lunas',
      value: formatCurrency(stats.totalUnpaidFines),
      sub:   'total tagihan',
      icon:  AlertTriangle,
      color: stats.totalUnpaidFines > 0 ? 'red' : 'emerald',
      href:  '/admin/fines?status=unpaid',
      alert: stats.totalUnpaidFines > 0,
      alertMsg: 'ada tagihan denda belum terlunasi',
    },
    {
      label: 'Reservasi Aktif',
      value: stats.activeReservations.toLocaleString('id'),
      sub:   'pending & siap diambil',
      icon:  TrendingUp,
      color: 'indigo',
      href:  '/admin/reservations',
    },
  ]

  // ── Quick actions ──────────────────────────────────────────
  const quickActions = [
    { href: '/admin/books',       label: 'Tambah Buku',    icon: Plus,         style: 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-200' },
    { href: '/admin/loans/new',   label: 'Proses Pinjam',  icon: BookMarked,   style: 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' },
    { href: '/admin/members',     label: 'Tambah Anggota', icon: Users,        style: 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' },
    ...(isAdmin ? [
      { href: '/admin/reports',   label: 'Laporan',        icon: FileBarChart, style: 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' },
    ] : []),
  ]

  return (
    <div className="space-y-8">

      {/* ── Page header ───────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm text-slate-400">{dateLabel}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 font-display">
            {timeGreeting}, {name}! {isAdmin ? '👑' : '📚'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Berikut ringkasan aktivitas perpustakaan hari ini.
          </p>
        </div>

        {/* Quick actions */}
        <div className="flex flex-wrap gap-2">
          {quickActions.map((qa) => (
            <Link
              key={qa.href}
              href={qa.href}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-150 ${qa.style}`}
            >
              <qa.icon size={15} />
              {qa.label}
            </Link>
          ))}
        </div>
      </div>

      {/* ── Stat cards grid ───────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      {/* ── Tabel-tabel ───────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* Peminjaman Terbaru */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-800">Peminjaman Terbaru</h2>
              <p className="text-xs text-slate-400">5 transaksi terkini</p>
            </div>
            <Link
              href="/admin/loans"
              className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
            >
              Lihat semua <ArrowRight size={13} />
            </Link>
          </div>

          <DataTable
            columns={LOAN_COLUMNS}
            data={recentLoans}
            renderCell={renderLoanCell}
            emptyMessage="Belum ada peminjaman"
            rowHref={(row) => `/loans/${row.id}`}
            compact
          />
        </section>

        {/* Jatuh Tempo Hari Ini */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-800">Jatuh Tempo Hari Ini</h2>
              <p className="text-xs text-slate-400">
                {dueToday.length > 0
                  ? `${dueToday.length} item perlu dikembalikan`
                  : 'Tidak ada jatuh tempo hari ini'}
              </p>
            </div>
            <Link
              href="/admin/loans?filter=due_today"
              className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
            >
              Lihat semua <ArrowRight size={13} />
            </Link>
          </div>

          <DataTable
            columns={DUE_COLUMNS}
            data={dueToday}
            renderCell={renderDueCell}
            emptyMessage="Tidak ada buku jatuh tempo hari ini 🎉"
            compact
          />
        </section>
      </div>

      {/* ── Footer info ───────────────────────────────────── */}
      <p className="text-center text-xs text-slate-300">
        Data diperbarui setiap kali halaman dimuat · SIPUS v1.0.0
      </p>
    </div>
  )
}
