// app/(dashboard)/member/page.jsx
// Dashboard Anggota Perpustakaan — SIPUS
// Server Component · URL: /member

import { requireMember }              from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { formatDate, formatCurrency, getDaysOverdue } from '@/lib/utils'
import Link from 'next/link'
import {
  BookOpen, Clock, Receipt, CalendarCheck, AlertTriangle,
  CheckCircle, BookMarked, Search, ChevronRight, Info,
} from 'lucide-react'
import { differenceInDays, parseISO, isBefore, addDays } from 'date-fns'

export const metadata = { title: 'Dashboard Anggota | SIPUS' }

// ─── Data Fetcher ───────────────────────────────────────────────────────────
async function getMemberPortalData(userId) {
  const sb = createSupabaseServerClient()

  // Ambil profil member
  const { data: member } = await sb
    .from('members')
    .select('id, name, nim, email, phone, status, member_since')
    .eq('user_id', userId)
    .single()

  if (!member) return { member: null, activeLoans: [], unpaidFines: [], reservations: [] }

  const [loansRes, finesRes, reservationsRes] = await Promise.all([
    // Peminjaman aktif/terlambat
    sb.from('loans')
      .select('id, loan_date, due_date, return_date, status, books(id, title, author, cover_url)')
      .eq('member_id', member.id)
      .in('status', ['active', 'overdue'])
      .order('due_date', { ascending: true }),

    // Denda belum lunas
    sb.from('fines')
      .select('id, amount, reason, status, created_at, loans(books(title))')
      .eq('member_id', member.id)
      .eq('status', 'unpaid')
      .order('created_at', { ascending: false }),

    // Reservasi aktif
    sb.from('reservations')
      .select('id, status, reserved_at, expires_at, queue_number, books(id, title, author)')
      .eq('member_id', member.id)
      .in('status', ['pending', 'ready'])
      .order('created_at', { ascending: false }),
  ])

  return {
    member,
    activeLoans:  loansRes.data      ?? [],
    unpaidFines:  finesRes.data      ?? [],
    reservations: reservationsRes.data ?? [],
  }
}

// ─── Helper: hitung hari tersisa ────────────────────────────────────────────
function getDaysLeft(dueDateStr) {
  if (!dueDateStr) return null
  const due = parseISO(dueDateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return differenceInDays(due, today)
}

// ─── Sub-komponen: Stat Card ─────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color, href }) {
  const colorMap = {
    blue:   'bg-blue-50 border-blue-200 text-blue-700',
    amber:  'bg-amber-50 border-amber-200 text-amber-700',
    red:    'bg-red-50 border-red-200 text-red-700',
    green:  'bg-green-50 border-green-200 text-green-700',
    purple: 'bg-purple-50 border-purple-200 text-purple-700',
  }
  const iconColorMap = {
    blue: 'text-blue-500', amber: 'text-amber-500',
    red: 'text-red-500', green: 'text-green-500', purple: 'text-purple-500',
  }
  const card = (
    <div className={`rounded-xl border p-5 flex items-center gap-4 ${colorMap[color]} transition-all hover:shadow-md`}>
      <div className={`p-3 rounded-lg bg-white/60 ${iconColorMap[color]}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-sm font-medium opacity-80">{label}</p>
      </div>
    </div>
  )
  if (href) return <Link href={href}>{card}</Link>
  return card
}

// ─── Sub-komponen: Loan Card dengan countdown ────────────────────────────────
function LoanCard({ loan }) {
  const daysLeft = getDaysLeft(loan.due_date)
  const isOverdue = daysLeft !== null && daysLeft < 0
  const isUrgent  = daysLeft !== null && daysLeft >= 0 && daysLeft <= 3

  const countdownColor = isOverdue
    ? 'bg-red-100 text-red-700 border-red-200'
    : isUrgent
      ? 'bg-amber-100 text-amber-700 border-amber-200'
      : 'bg-green-100 text-green-700 border-green-200'

  const countdownText = isOverdue
    ? `Terlambat ${Math.abs(daysLeft)} hari`
    : daysLeft === 0
      ? 'Jatuh tempo hari ini!'
      : `${daysLeft} hari lagi`

  return (
    <div className="flex gap-4 p-4 bg-white rounded-xl border border-gray-200 hover:border-blue-300 hover:shadow-sm transition-all">
      {/* Cover */}
      <div className="w-12 h-16 rounded-lg bg-gradient-to-br from-blue-400 to-blue-600 flex-shrink-0 flex items-center justify-center overflow-hidden">
        {loan.books?.cover_url
          ? <img src={loan.books.cover_url} alt="" className="w-full h-full object-cover" />
          : <BookOpen size={20} className="text-white" />
        }
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 truncate text-sm">{loan.books?.title ?? '-'}</p>
        <p className="text-xs text-gray-500 mt-0.5">{loan.books?.author ?? '-'}</p>
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <span className="text-xs text-gray-400">Dipinjam {formatDate(loan.loan_date)}</span>
          <span className="text-gray-300">·</span>
          <span className="text-xs text-gray-400">Jatuh tempo {formatDate(loan.due_date)}</span>
        </div>
      </div>

      {/* Countdown badge */}
      <div className={`self-center px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${countdownColor}`}>
        {countdownText}
      </div>
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default async function MemberDashboardPage() {
  const { session } = await requireMember()
  const displayName = session.user.user_metadata?.name ?? session.user.email?.split('@')[0] ?? 'Anggota'

  const { member, activeLoans, unpaidFines, reservations } = await getMemberPortalData(session.user.id)

  const totalUnpaid = unpaidFines.reduce((s, f) => s + (f.amount ?? 0), 0)
  const dueWithin7 = activeLoans.filter(l => {
    const days = getDaysLeft(l.due_date)
    return days !== null && days >= 0 && days <= 7
  }).length

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">

      {/* ── Sambutan ─────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Halo, <span className="text-blue-600">{displayName}</span>! 👋
        </h1>
        <p className="text-gray-500 mt-1 text-sm">
          Selamat datang di portal anggota perpustakaan.
          {member?.nim && <span className="ml-1">NIM: <strong>{member.nim}</strong></span>}
        </p>
      </div>

      {/* ── Alert Denda Belum Lunas ───────────────────────────── */}
      {unpaidFines.length > 0 && (
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-300 rounded-xl">
          <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={20} />
          <div className="flex-1">
            <p className="font-semibold text-red-800 text-sm">Kamu memiliki denda yang belum lunas</p>
            <p className="text-red-700 text-sm mt-0.5">
              Total denda: <strong>{formatCurrency(totalUnpaid)}</strong>.
              Segera lunasi untuk menghindari penangguhan keanggotaan.
            </p>
          </div>
          <Link
            href="/member/fines"
            className="text-xs font-semibold text-red-700 underline underline-offset-2 whitespace-nowrap"
          >
            Lihat Denda →
          </Link>
        </div>
      )}

      {/* ── Stat Cards ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={BookMarked}
          label="Sedang Dipinjam"
          value={activeLoans.length}
          color="blue"
          href="/member/history?status=active"
        />
        <StatCard
          icon={Clock}
          label="Akan Jatuh Tempo"
          value={dueWithin7}
          color={dueWithin7 > 0 ? 'amber' : 'green'}
        />
        <StatCard
          icon={Receipt}
          label="Denda Aktif"
          value={unpaidFines.length > 0 ? formatCurrency(totalUnpaid) : 'Nihil'}
          color={unpaidFines.length > 0 ? 'red' : 'green'}
          href="/member/fines"
        />
        <StatCard
          icon={CalendarCheck}
          label="Reservasi Aktif"
          value={reservations.length}
          color="purple"
          href="/member/reservations"
        />
      </div>

      {/* ── Buku yang Sedang Dipinjam ─────────────────────────── */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-gray-800 flex items-center gap-2">
            <BookMarked size={18} className="text-blue-500" />
            Buku yang Sedang Dipinjam
          </h2>
          <Link href="/member/history" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
            Lihat semua <ChevronRight size={14} />
          </Link>
        </div>

        {activeLoans.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
            <BookOpen size={36} className="mx-auto text-gray-300 mb-2" />
            <p className="text-gray-500 text-sm">Tidak ada buku yang sedang dipinjam.</p>
            <Link href="/" className="mt-2 inline-flex items-center gap-1 text-blue-600 text-sm hover:underline">
              <Search size={14} /> Cari buku di katalog
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {activeLoans.map(loan => (
              <LoanCard key={loan.id} loan={loan} />
            ))}
          </div>
        )}
      </section>

      {/* ── Reservasi Aktif ──────────────────────────────────── */}
      {reservations.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-gray-800 flex items-center gap-2">
              <CalendarCheck size={18} className="text-purple-500" />
              Reservasi Aktif
            </h2>
            <Link href="/member/reservations" className="text-sm text-purple-600 hover:underline flex items-center gap-1">
              Kelola <ChevronRight size={14} />
            </Link>
          </div>
          <div className="space-y-2">
            {reservations.map(r => (
              <div key={r.id} className="flex items-center justify-between p-4 bg-purple-50 border border-purple-200 rounded-xl">
                <div>
                  <p className="text-sm font-semibold text-gray-800">{r.books?.title ?? '-'}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Antrian ke-{r.queue_number}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                  r.status === 'ready'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-purple-100 text-purple-700'
                }`}>
                  {r.status === 'ready' ? '✓ Siap Diambil' : 'Menunggu'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Link aksi cepat ──────────────────────────────────── */}
      <section>
        <h2 className="text-base font-semibold text-gray-800 mb-3">Aksi Cepat</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { href: '/',              icon: Search,        label: 'Cari Buku',      color: 'text-blue-600',   bg: 'bg-blue-50 hover:bg-blue-100 border-blue-200' },
            { href: '/member/history',icon: BookOpen,      label: 'Riwayat Pinjam', color: 'text-green-600',  bg: 'bg-green-50 hover:bg-green-100 border-green-200' },
            { href: '/member/fines',  icon: Receipt,       label: 'Denda Saya',     color: 'text-red-600',    bg: 'bg-red-50 hover:bg-red-100 border-red-200' },
            { href: '/member/profile',icon: CheckCircle,   label: 'Profil Saya',    color: 'text-gray-600',   bg: 'bg-gray-50 hover:bg-gray-100 border-gray-200' },
          ].map(({ href, icon: Icon, label, color, bg }) => (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${bg}`}
            >
              <Icon size={22} className={color} />
              <span className="text-xs font-medium text-gray-700 text-center">{label}</span>
            </Link>
          ))}
        </div>
      </section>

    </div>
  )
}
