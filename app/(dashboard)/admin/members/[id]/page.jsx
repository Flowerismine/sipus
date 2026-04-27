// app/(dashboard)/admin/members/[id]/page.jsx
// Halaman Detail Anggota — Server Component
// Profil lengkap + statistik + riwayat pinjam + denda aktif

import { notFound }      from 'next/navigation'
import Link              from 'next/link'
import { requireStaff }  from '@/lib/auth'
import { getMemberById } from '@/lib/actions/members'
import { formatDate, formatDateShort } from '@/lib/utils'
import {
  ArrowLeft, Users, Mail, Phone, MapPin, Hash,
  Calendar, BookOpen, AlertCircle, Clock, CheckCircle2,
  TrendingUp, BookMarked, Banknote,
} from 'lucide-react'
import { MemberStatusBadge } from '../_components/MembersClient'
import MemberDetailClient    from '../_components/MemberDetailClient'

export async function generateMetadata({ params }) {
  const { member } = await getMemberById(params.id)
  return {
    title: member ? `${member.name} | Anggota SIPUS` : 'Anggota Tidak Ditemukan | SIPUS',
  }
}

export const dynamic = 'force-dynamic'

// ── Sub-komponen ──────────────────────────────────────────────────────────────

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100">
        <Icon size={13} className="text-slate-500" />
      </div>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{label}</p>
        <p className="text-sm font-medium text-slate-700 mt-0.5">{value}</p>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, sub, color = 'blue' }) {
  const colors = {
    blue:   { bg: 'bg-blue-50',   icon: 'text-blue-600',   val: 'text-blue-700'   },
    emerald:{ bg: 'bg-emerald-50',icon: 'text-emerald-600',val: 'text-emerald-700'},
    amber:  { bg: 'bg-amber-50',  icon: 'text-amber-600',  val: 'text-amber-700'  },
    red:    { bg: 'bg-red-50',    icon: 'text-red-600',    val: 'text-red-700'    },
  }
  const c = colors[color]
  return (
    <div className={cn('rounded-2xl border border-slate-200 bg-white p-5 flex items-center gap-4 shadow-sm')}>
      <div className={cn('flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl', c.bg)}>
        <Icon size={20} className={c.icon} />
      </div>
      <div>
        <p className="text-xs text-slate-400 font-medium">{label}</p>
        <p className={cn('text-2xl font-bold mt-0.5', c.val)}>{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

function LoanStatusBadge({ status }) {
  const map = {
    active:    { cls: 'bg-blue-50 text-blue-700 ring-blue-200',    label: 'Dipinjam'   },
    returned:  { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', label: 'Dikembalikan' },
    overdue:   { cls: 'bg-red-50 text-red-700 ring-red-200',       label: 'Terlambat'  },
  }
  const s = map[status] ?? { cls: 'bg-slate-100 text-slate-500 ring-slate-200', label: status }
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1', s.cls)}>
      {s.label}
    </span>
  )
}

// ── Avatar besar ──────────────────────────────────────────────────────────────

function MemberAvatar({ name, status }) {
  const initial = name?.charAt(0)?.toUpperCase() ?? '?'
  return (
    <div className="relative">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-3xl font-bold text-white shadow-lg shadow-emerald-200">
        {initial}
      </div>
      {status === 'blocked' && (
        <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 ring-2 ring-white">
          <AlertCircle size={12} className="text-white" />
        </div>
      )}
      {status === 'active' && (
        <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-white">
          <CheckCircle2 size={12} className="text-white" />
        </div>
      )}
    </div>
  )
}

// ── cn helper ─────────────────────────────────────────────────────────────────
function cn(...cls) { return cls.filter(Boolean).join(' ') }

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function MemberDetailPage({ params }) {
  const { role }                         = await requireStaff()
  const { member, stats, loans, fines, error } = await getMemberById(params.id)

  if (error || !member) notFound()

  const isAdmin = role === 'admin'

  return (
    <div className="space-y-6">

      {/* ── Breadcrumb ─────────────────────────────────── */}
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Link
          href="/admin/members"
          className="hover:text-slate-600 transition-colors flex items-center gap-1"
        >
          <ArrowLeft size={13} /> Manajemen Anggota
        </Link>
        <span>/</span>
        <span className="text-slate-600 truncate max-w-xs">{member.name}</span>
      </div>

      {/* ── Profil card ─────────────────────────────────── */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-start">

          {/* Avatar + aksi */}
          <div className="flex flex-col items-center gap-4 sm:items-start">
            <MemberAvatar name={member.name} status={member.status} />
            <MemberStatusBadge status={member.status} />
          </div>

          {/* Info utama */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 font-display">
                  {member.name}
                </h1>
                {member.nim && (
                  <p className="mt-1 font-mono text-sm text-slate-400">
                    NIM: {member.nim}
                  </p>
                )}
              </div>

              {/* Tombol edit/blokir/hapus */}
              <MemberDetailClient member={member} isAdmin={isAdmin} />
            </div>

            {/* Info grid */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoRow icon={Mail}     label="Email"         value={member.email} />
              <InfoRow icon={Phone}    label="No. HP"        value={member.phone} />
              <InfoRow icon={MapPin}   label="Alamat"        value={member.address} />
              <InfoRow icon={Hash}     label="NIM / ID"      value={member.nim} />
              <InfoRow icon={Calendar} label="Tgl Bergabung" value={
                member.member_since
                  ? formatDate(member.member_since)
                  : formatDate(member.created_at)
              } />
            </div>
          </div>
        </div>
      </div>

      {/* ── Statistik ───────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon    = {TrendingUp}
          label   = "Total Peminjaman"
          value   = {stats.totalLoans}
          sub     = "Sepanjang waktu"
          color   = "blue"
        />
        <StatCard
          icon    = {BookMarked}
          label   = "Sedang Dipinjam"
          value   = {stats.activeLoans}
          sub     = {stats.activeLoans > 0 ? 'Belum dikembalikan' : 'Tidak ada'}
          color   = {stats.activeLoans > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          icon    = {Banknote}
          label   = "Denda Belum Lunas"
          value   = {stats.unpaidFines > 0
            ? `Rp ${stats.unpaidFines.toLocaleString('id-ID')}`
            : '—'}
          sub     = {stats.unpaidFines > 0 ? 'Harus dilunasi' : 'Bersih'}
          color   = {stats.unpaidFines > 0 ? 'red' : 'emerald'}
        />
      </div>

      {/* ── Denda aktif ─────────────────────────────────── */}
      {fines.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-red-100 bg-red-50 px-6 py-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100">
              <Banknote size={16} className="text-red-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-red-800">Denda Belum Lunas</h2>
              <p className="text-xs text-red-600">
                Total: Rp {stats.unpaidFines.toLocaleString('id-ID')}
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  {['Buku', 'Alasan', 'Jumlah', 'Tanggal'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fines.map(fine => (
                  <tr key={fine.id} className="hover:bg-red-50/30 transition-colors">
                    <td className="px-5 py-3 text-sm text-slate-700">
                      {fine.loans?.books?.title ?? '—'}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">{fine.reason ?? '—'}</td>
                    <td className="px-5 py-3">
                      <span className="text-sm font-semibold text-red-700">
                        Rp {Number(fine.amount).toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {formatDateShort(fine.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Riwayat pinjam ──────────────────────────────── */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
              <BookOpen size={16} className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-800">Riwayat Peminjaman</h2>
              <p className="text-xs text-slate-400">
                {loans.length > 0
                  ? `${loans.length} transaksi terakhir`
                  : 'Belum ada riwayat'}
              </p>
            </div>
          </div>
          <Link
            href={`/admin/loans?member_id=${member.id}`}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
          >
            Lihat semua →
          </Link>
        </div>

        {loans.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
              <BookOpen size={20} strokeWidth={1.5} className="text-slate-400" />
            </div>
            <p className="mt-3 text-sm text-slate-500">Belum pernah meminjam buku</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  {['Judul Buku', 'Tgl Pinjam', 'Jatuh Tempo', 'Dikembalikan', 'Status'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loans.map(loan => (
                  <tr key={loan.id} className="hover:bg-slate-50 transition-colors">
                    {/* Judul */}
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {/* Mini cover */}
                        <div className="h-9 w-7 flex-shrink-0 overflow-hidden rounded-md bg-gradient-to-br from-blue-100 to-indigo-100 shadow-sm">
                          {loan.books?.cover_url ? (
                            <img
                              src={loan.books.cover_url}
                              alt={loan.books.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <BookOpen size={10} className="text-blue-300" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-700 truncate max-w-[200px]">
                            {loan.books?.title ?? '—'}
                          </p>
                          {loan.books?.author && (
                            <p className="text-[10px] text-slate-400 truncate max-w-[200px]">
                              {loan.books.author}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {formatDateShort(loan.loan_date)}
                    </td>
                    <td className="px-5 py-3">
                      <span className={cn(
                        'text-xs',
                        loan.status === 'overdue'
                          ? 'font-semibold text-red-600'
                          : 'text-slate-600'
                      )}>
                        {formatDateShort(loan.due_date)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {loan.return_date
                        ? formatDateShort(loan.return_date)
                        : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-5 py-3">
                      <LoanStatusBadge status={loan.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  )
}
