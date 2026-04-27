'use client'

// app/(dashboard)/member/reservations/_components/MemberReservationsClient.jsx
// Tampilan reservasi untuk member: daftar, status antrian, tombol batalkan

import { useState, useTransition } from 'react'
import {
  CalendarCheck, Clock, CheckCircle2, XCircle, Ban,
  AlertTriangle, Loader2, BookOpen, CalendarX, ListOrdered,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { cancelReservation } from '@/lib/actions/reservations'

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}

function formatDateTime(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function getDaysLeft(expiresAt) {
  if (!expiresAt) return null
  const diff = new Date(expiresAt) - new Date()
  if (diff <= 0) return 0
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

// ── Status config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  pending: {
    label:   'Menunggu',
    icon:    <Clock size={14} />,
    cls:     'bg-amber-50 border-amber-200 text-amber-700',
    badgeCls: 'bg-amber-100 text-amber-700',
    dot:     'bg-amber-400 animate-pulse',
    desc:    (r) => `Kamu berada di posisi antrian ke-${r.queue_number}`,
  },
  ready: {
    label:   'Siap Diambil',
    icon:    <CalendarCheck size={14} />,
    cls:     'bg-violet-50 border-violet-300 text-violet-700',
    badgeCls: 'bg-violet-100 text-violet-700',
    dot:     'bg-violet-500',
    desc:    (r) => {
      const days = getDaysLeft(r.expires_at)
      if (days === null) return 'Segera ambil buku kamu!'
      if (days === 0)    return '⚠️ Batas pengambilan hari ini!'
      return `Ambil sebelum ${formatDateTime(r.expires_at)} (${days} hari lagi)`
    },
  },
  fulfilled: {
    label:   'Terpenuhi',
    icon:    <CheckCircle2 size={14} />,
    cls:     'bg-emerald-50 border-emerald-200 text-emerald-700',
    badgeCls: 'bg-emerald-100 text-emerald-700',
    dot:     'bg-emerald-500',
    desc:    () => 'Buku berhasil dipinjam.',
  },
  cancelled: {
    label:   'Dibatalkan',
    icon:    <Ban size={14} />,
    cls:     'bg-slate-50 border-slate-200 text-slate-500',
    badgeCls: 'bg-slate-100 text-slate-500',
    dot:     'bg-slate-400',
    desc:    () => 'Reservasi telah dibatalkan.',
  },
  expired: {
    label:   'Kadaluarsa',
    icon:    <CalendarX size={14} />,
    cls:     'bg-red-50 border-red-200 text-red-600',
    badgeCls: 'bg-red-100 text-red-600',
    dot:     'bg-red-400',
    desc:    () => 'Waktu pengambilan habis, reservasi kadaluarsa.',
  },
}

// ── Card reservasi ────────────────────────────────────────────────────────────

function ReservationCard({ reservation, onCancel }) {
  const cfg  = STATUS_CONFIG[reservation.status] ?? STATUS_CONFIG.cancelled
  const book = reservation.books
  const isActive = ['pending', 'ready'].includes(reservation.status)
  const isReady  = reservation.status === 'ready'
  const days     = isReady ? getDaysLeft(reservation.expires_at) : null

  return (
    <div className={cn(
      'rounded-2xl border-2 p-5 transition-all',
      cfg.cls,
      isReady && (days !== null && days <= 1) ? 'ring-2 ring-violet-400 ring-offset-1' : '',
    )}>
      {/* Top row */}
      <div className="flex items-start justify-between gap-3">
        {/* Buku info */}
        <div className="flex gap-3 min-w-0">
          {/* Cover placeholder */}
          <div className="h-16 w-12 shrink-0 rounded-lg bg-white/60 border border-white/80 flex items-center justify-center">
            {book?.cover_url
              ? <img src={book.cover_url} alt="" className="h-full w-full object-cover rounded-lg" />
              : <BookOpen size={18} className="text-slate-400" />
            }
          </div>

          <div className="min-w-0">
            <p className="font-bold text-slate-900 text-[15px] leading-snug line-clamp-2">
              {book?.title ?? 'Judul tidak diketahui'}
            </p>
            <p className="text-[12px] text-slate-500 mt-0.5">{book?.author ?? ''}</p>
          </div>
        </div>

        {/* Status badge */}
        <span className={cn(
          'shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold',
          cfg.badgeCls,
        )}>
          <span className={cn('h-1.5 w-1.5 rounded-full', cfg.dot)} />
          {cfg.label}
        </span>
      </div>

      {/* Status description */}
      <div className={cn(
        'mt-3 rounded-xl px-3 py-2.5 text-[12px] font-medium bg-white/50',
        isReady && 'bg-white/80',
      )}>
        <div className="flex items-center gap-1.5">
          {cfg.icon}
          <span>{cfg.desc(reservation)}</span>
        </div>
      </div>

      {/* Meta info */}
      <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-500">
        <div>
          <span className="font-semibold uppercase tracking-wide text-slate-400 text-[10px]">No. Antrian</span>
          <p className="font-bold text-slate-700 text-base">#{reservation.queue_number}</p>
        </div>
        <div>
          <span className="font-semibold uppercase tracking-wide text-slate-400 text-[10px]">Tgl Reservasi</span>
          <p className="font-medium text-slate-700">{formatDate(reservation.reserved_at)}</p>
        </div>
        {isReady && (
          <div className="col-span-2">
            <span className="font-semibold uppercase tracking-wide text-slate-400 text-[10px]">Batas Pengambilan</span>
            <p className={cn(
              'font-semibold',
              days === 0 ? 'text-red-600' : days !== null && days <= 1 ? 'text-amber-600' : 'text-violet-700',
            )}>
              {formatDateTime(reservation.expires_at)}
            </p>
          </div>
        )}
      </div>

      {/* Aksi */}
      {isActive && (
        <div className="mt-4">
          <button
            onClick={() => onCancel(reservation)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200
                       bg-white/80 py-2 text-[12px] font-semibold text-red-600 hover:bg-red-50 transition-colors"
          >
            <Ban size={13} />
            Batalkan Reservasi
          </button>
        </div>
      )}
    </div>
  )
}

// ── Confirm modal ─────────────────────────────────────────────────────────────

function CancelModal({ reservation, onConfirm, onClose, isPending }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-xl">
        <div className="p-6 space-y-2">
          <div className="flex items-center gap-2 text-red-600">
            <AlertTriangle size={18} />
            <p className="font-bold text-slate-900">Batalkan Reservasi?</p>
          </div>
          <p className="text-sm text-slate-500">
            Yakin ingin membatalkan reservasi buku{' '}
            <span className="font-semibold text-slate-700">"{reservation?.books?.title}"</span>?
            Posisi antrian kamu akan hilang.
          </p>
        </div>
        <div className="flex gap-2 border-t border-slate-100 p-4">
          <button
            onClick={onClose}
            disabled={isPending}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600
                       hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            Tidak
          </button>
          <button
            onClick={onConfirm}
            disabled={isPending}
            className="flex-1 rounded-xl bg-red-500 py-2.5 text-sm font-semibold text-white
                       hover:bg-red-600 disabled:opacity-60 transition-colors flex items-center justify-center gap-1.5"
          >
            {isPending && <Loader2 size={13} className="animate-spin" />}
            Ya, Batalkan
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function MemberReservationsClient({ reservations, memberId }) {
  const [confirmTarget, setConfirmTarget] = useState(null)
  const [toast, setToast]                = useState(null)
  const [isPending, startTransition]     = useTransition()

  const active = reservations.filter(r => ['pending', 'ready'].includes(r.status))
  const done   = reservations.filter(r => !['pending', 'ready'].includes(r.status))

  function showToast(ok, msg) {
    setToast({ ok, msg })
    setTimeout(() => setToast(null), 4000)
  }

  function handleCancelClick(reservation) {
    setConfirmTarget(reservation)
  }

  function handleConfirmCancel() {
    if (!confirmTarget) return
    startTransition(async () => {
      const res = await cancelReservation(confirmTarget.id)
      setConfirmTarget(null)
      if (res.error) showToast(false, res.error)
      else showToast(true, 'Reservasi berhasil dibatalkan.')
    })
  }

  if (reservations.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white/50 py-16 text-center">
        <CalendarCheck size={36} className="mx-auto mb-3 text-slate-300" />
        <p className="text-sm font-medium text-slate-400">Kamu belum memiliki reservasi buku</p>
        <p className="mt-1 text-[12px] text-slate-400">
          Reservasi tersedia saat stok buku habis di halaman katalog.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">

      {/* Toast */}
      {toast && (
        <div className={cn(
          'fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg',
          toast.ok ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white',
        )}>
          {toast.ok ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
          {toast.msg}
        </div>
      )}

      {/* Confirm modal */}
      {confirmTarget && (
        <CancelModal
          reservation={confirmTarget}
          onConfirm={handleConfirmCancel}
          onClose={() => setConfirmTarget(null)}
          isPending={isPending}
        />
      )}

      {/* Reservasi aktif */}
      {active.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-700 uppercase tracking-wide">
            <ListOrdered size={15} className="text-violet-500" />
            Antrian Aktif ({active.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {active.map(r => (
              <ReservationCard
                key={r.id}
                reservation={r}
                onCancel={handleCancelClick}
              />
            ))}
          </div>
        </section>
      )}

      {/* Riwayat */}
      {done.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-400 uppercase tracking-wide">
            <CalendarCheck size={15} />
            Riwayat ({done.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {done.map(r => (
              <ReservationCard
                key={r.id}
                reservation={r}
                onCancel={handleCancelClick}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
