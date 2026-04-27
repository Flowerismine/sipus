// app/(dashboard)/admin/loans/[id]/page.jsx
// Halaman Detail Peminjaman — Server Component
// Profil lengkap + timeline status + tombol aksi

import { notFound }           from 'next/navigation'
import Link                   from 'next/link'
import { requireStaff }       from '@/lib/auth'
import { getLoanById }        from '@/lib/actions/loans'
import { formatDate, formatDateShort } from '@/lib/utils'
import {
  ArrowLeft, BookMarked, User, BookOpen,
  Calendar, Clock, CheckCircle2, AlertTriangle,
  MapPin, Hash, Building2, RotateCcw, BookX,
} from 'lucide-react'
import { LoanStatusBadge }    from '../_components/LoansClient'
import LoanDetailClient       from '../_components/LoanDetailClient'

export async function generateMetadata({ params }) {
  const { loan } = await getLoanById(params.id)
  if (!loan) return { title: 'Peminjaman | SIPUS' }
  return { title: `Peminjaman — ${loan.books?.title ?? ''} | SIPUS` }
}

export const dynamic = 'force-dynamic'

// ── cn ─────────────────────────────────────────────────────────────────────────
function cn(...cls) { return cls.filter(Boolean).join(' ') }

// ── InfoItem ──────────────────────────────────────────────────────────────────
function InfoItem({ icon: Icon, label, value }) {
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

// ── Timeline ──────────────────────────────────────────────────────────────────
function Timeline({ loan }) {
  const today = new Date().toISOString().split('T')[0]

  const events = [
    {
      key:    'created',
      icon:   BookMarked,
      color:  'bg-blue-100 text-blue-600',
      line:   'bg-blue-200',
      label:  'Peminjaman Dibuat',
      date:   loan.loan_date,
      desc:   `Dipinjam oleh ${loan.members?.name}`,
      done:   true,
    },
    {
      key:    'due',
      icon:   Clock,
      color:  loan.status === 'overdue'
                ? 'bg-red-100 text-red-600'
                : loan.return_date || today > loan.due_date
                ? 'bg-slate-100 text-slate-400'
                : 'bg-amber-100 text-amber-600',
      line:   ['returned', 'lost'].includes(loan.status) ? 'bg-slate-200' : 'bg-dashed',
      label:  'Jatuh Tempo',
      date:   loan.due_date,
      desc:   loan.status === 'overdue'
                ? `Terlambat ${Math.round((new Date(today) - new Date(loan.due_date)) / 86400000)} hari`
                : loan.return_date && loan.return_date <= loan.due_date
                ? 'Dikembalikan tepat waktu'
                : loan.return_date
                ? 'Dikembalikan (terlambat)'
                : null,
      done:   loan.status !== 'active' || today >= loan.due_date,
    },
    ...(loan.return_date ? [{
      key:    'returned',
      icon:   CheckCircle2,
      color:  'bg-emerald-100 text-emerald-600',
      line:   null,
      label:  'Dikembalikan',
      date:   loan.return_date,
      desc:   `${
        loan.return_date > loan.due_date
          ? `Terlambat ${Math.round((new Date(loan.return_date) - new Date(loan.due_date)) / 86400000)} hari`
          : 'Tepat waktu'
      }`,
      done:   true,
    }] : []),
    ...(loan.status === 'lost' ? [{
      key:    'lost',
      icon:   BookX,
      color:  'bg-slate-100 text-slate-500',
      line:   null,
      label:  'Dinyatakan Hilang',
      date:   today,
      desc:   'Buku tidak dapat ditemukan kembali',
      done:   true,
    }] : []),
  ]

  return (
    <div className="space-y-0">
      {events.map((ev, i) => {
        const Icon = ev.icon
        const isLast = i === events.length - 1
        return (
          <div key={ev.key} className="flex gap-4">
            {/* Icon + vertical line */}
            <div className="flex flex-col items-center">
              <div className={cn(
                'flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full z-10',
                ev.done ? ev.color : 'bg-slate-100 text-slate-300'
              )}>
                <Icon size={16} />
              </div>
              {!isLast && (
                <div className={cn(
                  'w-0.5 flex-1 my-1 min-h-[1.5rem]',
                  ev.done ? 'bg-slate-200' : 'bg-slate-100'
                )} />
              )}
            </div>

            {/* Content */}
            <div className="pb-5 flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <p className={cn(
                  'text-sm font-semibold',
                  ev.done ? 'text-slate-800' : 'text-slate-400'
                )}>{ev.label}</p>
                <p className="text-xs text-slate-400 flex-shrink-0">{formatDateShort(ev.date)}</p>
              </div>
              {ev.desc && (
                <p className={cn(
                  'text-xs mt-0.5',
                  ev.key === 'due' && loan.status === 'overdue' ? 'text-red-500 font-medium' : 'text-slate-400'
                )}>
                  {ev.desc}
                </p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function LoanDetailPage({ params }) {
  const { role }        = await requireStaff()
  const { loan, error } = await getLoanById(params.id)

  if (error || !loan) notFound()

  const isActive  = ['active', 'overdue'].includes(loan.status)
  const daysLate  = loan.return_date && loan.due_date
    ? Math.max(0, Math.round((new Date(loan.return_date) - new Date(loan.due_date)) / 86400000))
    : 0

  return (
    <div className="space-y-6">

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Link href="/admin/loans" className="hover:text-slate-600 transition-colors flex items-center gap-1">
          <ArrowLeft size={13} /> Peminjaman
        </Link>
        <span>/</span>
        <span className="text-slate-600 truncate max-w-xs">
          {loan.books?.title ?? params.id.slice(0, 8)}
        </span>
      </div>

      {/* Header card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-start">

          {/* Cover buku */}
          <div className="flex-shrink-0">
            <div className="h-36 w-24 overflow-hidden rounded-xl bg-gradient-to-br from-blue-100 to-violet-200 shadow-md">
              {loan.books?.cover_url ? (
                <img src={loan.books.cover_url} alt={loan.books.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center">
                  <BookOpen size={28} className="text-blue-300" strokeWidth={1.5} />
                  <p className="text-[9px] text-blue-300 leading-tight font-medium line-clamp-3">
                    {loan.books?.title}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <LoanStatusBadge status={loan.status} />
                  {loan.status === 'overdue' && (
                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                      ⚠ Terlambat
                    </span>
                  )}
                </div>
                <h1 className="text-xl font-bold text-slate-900 font-display leading-snug">
                  {loan.books?.title ?? '—'}
                </h1>
                <p className="text-sm text-slate-400 mt-0.5">{loan.books?.author}</p>
              </div>

              {/* Aksi */}
              <LoanDetailClient loan={loan} />
            </div>

            {/* Info grid */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoItem icon={User}     label="Dipinjam oleh"  value={`${loan.members?.name} ${loan.members?.nim ? `(${loan.members.nim})` : ''}`} />
              <InfoItem icon={Calendar} label="Tgl Pinjam"     value={formatDate(loan.loan_date)} />
              <InfoItem icon={Clock}    label="Jatuh Tempo"    value={formatDate(loan.due_date)} />
              {loan.return_date && (
                <InfoItem
                  icon={CheckCircle2}
                  label="Tgl Kembali"
                  value={`${formatDate(loan.return_date)}${daysLate > 0 ? ` (terlambat ${daysLate} hari)` : ''}`}
                />
              )}
              {loan.notes && (
                <InfoItem icon={Hash} label="Catatan" value={loan.notes} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Grid: timeline + info buku */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Timeline */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-sm font-bold text-slate-800">Timeline Peminjaman</h2>
            <p className="text-xs text-slate-400">Kronologi status</p>
          </div>
          <div className="px-6 py-5">
            <Timeline loan={loan} />
          </div>
        </div>

        {/* Info buku */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-sm font-bold text-slate-800">Informasi Buku</h2>
            <p className="text-xs text-slate-400">Detail eksemplar yang dipinjam</p>
          </div>
          <div className="px-6 py-5 space-y-3">
            <InfoItem icon={BookOpen}  label="Judul"     value={loan.books?.title} />
            <InfoItem icon={User}      label="Penulis"   value={loan.books?.author} />
            <InfoItem icon={Building2} label="Penerbit"  value={loan.books?.publisher} />
            <InfoItem icon={Hash}      label="ISBN"      value={loan.books?.isbn} />
            <InfoItem icon={MapPin}    label="Lokasi Rak" value={loan.books?.rack_location} />
            <div className="pt-2">
              <Link
                href={`/admin/books/${loan.book_id}`}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
              >
                Lihat detail buku →
              </Link>
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}
