'use client'

// app/(dashboard)/admin/reservations/_components/ReservationsClient.jsx
// Tabel manajemen reservasi: tabs, search, aksi batalkan & tandai diambil

import { useState, useTransition, useCallback } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import {
  Search, X, Loader2, CalendarCheck, Clock, CheckCircle2,
  XCircle, Ban, RefreshCw, AlertTriangle, ChevronLeft, ChevronRight,
  Users, BookOpen, CalendarX, ListOrdered,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { cancelReservation, fulfillReservation, checkExpiredReservations } from '@/lib/actions/reservations'

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

function formatDateTime(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function isExpiringSoon(expiresAt, status) {
  if (status !== 'ready' || !expiresAt) return false
  const diff = new Date(expiresAt) - new Date()
  return diff > 0 && diff < 12 * 60 * 60 * 1000 // < 12 jam
}

function isExpired(expiresAt, status) {
  if (status !== 'ready' || !expiresAt) return false
  return new Date(expiresAt) < new Date()
}

// ── URL filter nav ────────────────────────────────────────────────────────────

function useFilterNav() {
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const navigate = useCallback((updates) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [k, v] of Object.entries(updates)) {
      if (v === '' || v == null) params.delete(k)
      else params.set(k, String(v))
    }
    if (!('page' in updates)) params.set('page', '1')
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }, [router, pathname, searchParams])

  return { navigate, isPending }
}

// ── Status Badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const map = {
    pending:   { cls: 'bg-amber-50   text-amber-700   ring-amber-200',   icon: <Clock size={10} />,         label: 'Menunggu'     },
    ready:     { cls: 'bg-violet-50  text-violet-700  ring-violet-200',  icon: <CheckCircle2 size={10} />,  label: 'Siap Diambil' },
    fulfilled: { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', icon: <CheckCircle2 size={10} />,  label: 'Terpenuhi'   },
    cancelled: { cls: 'bg-slate-100  text-slate-500   ring-slate-200',   icon: <Ban size={10} />,           label: 'Dibatalkan'  },
    expired:   { cls: 'bg-red-50     text-red-600     ring-red-200',     icon: <CalendarX size={10} />,    label: 'Kadaluarsa'  },
  }
  const s = map[status] ?? map.cancelled
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1',
      s.cls,
    )}>
      {s.icon}
      {s.label}
    </span>
  )
}

// ── Konfirmasi Modal ──────────────────────────────────────────────────────────

function ConfirmModal({ title, message, confirmLabel, confirmClass, onConfirm, onClose, isPending }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-xl">
        <div className="p-6 space-y-3">
          <p className="text-sm font-bold text-slate-900">{title}</p>
          <p className="text-sm text-slate-500">{message}</p>
        </div>
        <div className="flex gap-2 border-t border-slate-100 p-4">
          <button
            onClick={onClose}
            disabled={isPending}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600
                       hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            disabled={isPending}
            className={cn(
              'flex-1 rounded-xl py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5',
              confirmClass,
            )}
          >
            {isPending ? <Loader2 size={14} className="animate-spin" /> : null}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Tabs config ───────────────────────────────────────────────────────────────

const TABS = [
  { key: 'pending',   label: 'Menunggu',     statKey: 'waiting'   },
  { key: 'ready',     label: 'Siap Diambil', statKey: 'ready'     },
  { key: 'fulfilled', label: 'Selesai',      statKey: 'fulfilled' },
  { key: 'done',      label: 'Dibatalkan',   statKey: 'done'      },
]

// ── Main Component ────────────────────────────────────────────────────────────

export default function ReservationsClient({
  initialData,
  initialCount,
  initialTotalPages,
  currentPage,
  currentSearch,
  currentStatus,
  stats,
}) {
  const { navigate, isPending } = useFilterNav()

  // Local state untuk aksi
  const [confirmModal, setConfirmModal]     = useState(null) // { type, reservation }
  const [toast, setToast]                   = useState(null) // { ok, msg }
  const [actionPending, startAction]        = useTransition()
  const [checkingExpired, startCheckExpired] = useTransition()

  // ── Search debounce sederhana ──────────────────────────────────────────────
  const [searchValue, setSearchValue] = useState(currentSearch)

  const handleSearchKey = (e) => {
    if (e.key === 'Enter') navigate({ search: searchValue })
  }

  // ── Aksi ───────────────────────────────────────────────────────────────────

  function showToast(ok, msg) {
    setToast({ ok, msg })
    setTimeout(() => setToast(null), 4000)
  }

  function handleCancelClick(reservation) {
    setConfirmModal({ type: 'cancel', reservation })
  }

  function handleFulfillClick(reservation) {
    setConfirmModal({ type: 'fulfill', reservation })
  }

  function handleConfirm() {
    if (!confirmModal) return
    const { type, reservation } = confirmModal

    startAction(async () => {
      const res = type === 'cancel'
        ? await cancelReservation(reservation.id)
        : await fulfillReservation(reservation.id)

      setConfirmModal(null)
      if (res.error) showToast(false, res.error)
      else showToast(true, type === 'cancel' ? 'Reservasi berhasil dibatalkan.' : 'Reservasi ditandai sudah diambil.')
    })
  }

  function handleCheckExpired() {
    startCheckExpired(async () => {
      const res = await checkExpiredReservations()
      if (res.error) showToast(false, res.error)
      else showToast(true, res.count > 0
        ? `${res.count} reservasi kadaluarsa diproses, antrian berikutnya diaktifkan.`
        : 'Tidak ada reservasi yang kadaluarsa.'
      )
    })
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-4">

      {/* Toast */}
      {toast && (
        <div className={cn(
          'fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg transition-all',
          toast.ok
            ? 'bg-emerald-600 text-white'
            : 'bg-red-600 text-white',
        )}>
          {toast.ok ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
          {toast.msg}
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal && (
        <ConfirmModal
          title={confirmModal.type === 'cancel' ? 'Batalkan Reservasi?' : 'Tandai Sudah Diambil?'}
          message={
            confirmModal.type === 'cancel'
              ? `Batalkan reservasi "${confirmModal.reservation.books?.title}" untuk ${confirmModal.reservation.members?.name}?`
              : `Konfirmasi bahwa ${confirmModal.reservation.members?.name} sudah mengambil buku "${confirmModal.reservation.books?.title}"?`
          }
          confirmLabel={confirmModal.type === 'cancel' ? 'Ya, Batalkan' : 'Ya, Sudah Diambil'}
          confirmClass={confirmModal.type === 'cancel' ? 'bg-red-500 hover:bg-red-600' : 'bg-emerald-600 hover:bg-emerald-700'}
          onConfirm={handleConfirm}
          onClose={() => setConfirmModal(null)}
          isPending={actionPending}
        />
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Menunggu',     value: stats.waiting,   icon: <Clock size={15} />,        cls: 'text-amber-600',   bg: 'bg-amber-50'   },
          { label: 'Siap Diambil', value: stats.ready,     icon: <CalendarCheck size={15} />, cls: 'text-violet-600',  bg: 'bg-violet-50'  },
          { label: 'Terpenuhi',    value: stats.fulfilled, icon: <CheckCircle2 size={15} />,  cls: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Dibatalkan',   value: stats.done,      icon: <XCircle size={15} />,       cls: 'text-slate-500',   bg: 'bg-slate-100'  },
        ].map(s => (
          <div key={s.label} className="rounded-xl bg-white border border-slate-100 p-4 shadow-sm">
            <div className={cn('inline-flex h-8 w-8 items-center justify-center rounded-lg mb-2', s.bg, s.cls)}>
              {s.icon}
            </div>
            <p className="text-2xl font-extrabold text-slate-900">{s.value}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="rounded-xl bg-white border border-slate-100 shadow-sm overflow-hidden">

        {/* Tabs */}
        <div className="flex border-b border-slate-100 overflow-x-auto">
          {TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => navigate({ status: tab.key })}
              className={cn(
                'flex shrink-0 items-center gap-1.5 whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors border-b-2',
                currentStatus === tab.key
                  ? 'border-violet-500 text-violet-700 bg-violet-50/50'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50',
              )}
            >
              {tab.label}
              <span className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                currentStatus === tab.key ? 'bg-violet-100 text-violet-700' : 'bg-slate-100 text-slate-500',
              )}>
                {stats[tab.statKey] ?? 0}
              </span>
            </button>
          ))}
        </div>

        {/* Search + cek expired */}
        <div className="flex flex-col sm:flex-row gap-3 p-3 border-b border-slate-100">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={searchValue}
              onChange={e => setSearchValue(e.target.value)}
              onKeyDown={handleSearchKey}
              onBlur={() => navigate({ search: searchValue })}
              placeholder="Cari nama anggota, NIM, atau judul buku…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm
                         placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-100"
            />
            {searchValue && (
              <button
                onClick={() => { setSearchValue(''); navigate({ search: '' }) }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={13} />
              </button>
            )}
          </div>
          <button
            onClick={handleCheckExpired}
            disabled={checkingExpired}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2
                       text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            {checkingExpired
              ? <Loader2 size={13} className="animate-spin" />
              : <RefreshCw size={13} />
            }
            Cek Kadaluarsa
          </button>
        </div>

        {/* Tabel */}
        {isPending ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={22} className="animate-spin text-violet-400" />
          </div>
        ) : initialData.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-slate-400">
            <CalendarCheck size={32} className="opacity-30" />
            <p className="text-sm">Tidak ada reservasi ditemukan</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">No.</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">Anggota</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">Buku</th>
                  <th className="px-4 py-3 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">Antrian</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">Tgl Reservasi</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">Batas Ambil</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">Status</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-400">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialData.map((r, idx) => {
                  const expiringSoon = isExpiringSoon(r.expires_at, r.status)
                  const expiredNow   = isExpired(r.expires_at, r.status)

                  return (
                    <tr key={r.id} className={cn(
                      'hover:bg-slate-50/60 transition-colors',
                      expiringSoon && 'bg-amber-50/40',
                      expiredNow   && 'bg-red-50/30',
                    )}>
                      {/* Nomor urut */}
                      <td className="px-4 py-3 text-slate-400 text-xs">
                        {(currentPage - 1) * 15 + idx + 1}
                      </td>

                      {/* Anggota */}
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800 text-[13px]">
                          {r.members?.name ?? '—'}
                        </p>
                        <p className="text-[11px] text-slate-400">{r.members?.nim ?? r.members?.email ?? ''}</p>
                      </td>

                      {/* Buku */}
                      <td className="px-4 py-3 max-w-[200px]">
                        <p className="font-medium text-slate-700 text-[13px] line-clamp-2">
                          {r.books?.title ?? '—'}
                        </p>
                        <p className="text-[11px] text-slate-400">{r.books?.author ?? ''}</p>
                      </td>

                      {/* Nomor antrian */}
                      <td className="px-4 py-3 text-center">
                        <span className={cn(
                          'inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold',
                          r.status === 'pending'
                            ? 'bg-amber-100 text-amber-700'
                            : r.status === 'ready'
                              ? 'bg-violet-100 text-violet-700'
                              : 'bg-slate-100 text-slate-500',
                        )}>
                          {r.queue_number}
                        </span>
                      </td>

                      {/* Tgl reservasi */}
                      <td className="px-4 py-3 text-[12px] text-slate-600 whitespace-nowrap">
                        {formatDate(r.reserved_at)}
                      </td>

                      {/* Batas ambil */}
                      <td className="px-4 py-3 text-[12px] whitespace-nowrap">
                        {r.status === 'ready' ? (
                          <span className={cn(
                            'font-medium',
                            expiredNow   ? 'text-red-600' :
                            expiringSoon ? 'text-amber-600' :
                                           'text-slate-700',
                          )}>
                            {formatDateTime(r.expires_at)}
                            {expiringSoon && <span className="ml-1 text-[10px] animate-pulse">⚡ Segera!</span>}
                            {expiredNow   && <span className="ml-1 text-[10px]">⌛ Lewat</span>}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        <StatusBadge status={r.status} />
                      </td>

                      {/* Aksi */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {r.status === 'ready' && (
                            <button
                              onClick={() => handleFulfillClick(r)}
                              className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px]
                                         font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
                            >
                              <CheckCircle2 size={11} /> Sudah Diambil
                            </button>
                          )}
                          {['pending', 'ready'].includes(r.status) && (
                            <button
                              onClick={() => handleCancelClick(r)}
                              className="flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5
                                         text-[11px] font-semibold text-red-600 hover:bg-red-100 transition-colors whitespace-nowrap"
                            >
                              <Ban size={11} /> Batalkan
                            </button>
                          )}
                          {!['pending', 'ready'].includes(r.status) && (
                            <span className="text-[11px] text-slate-300 italic">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {initialTotalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
            <p className="text-[12px] text-slate-400">
              {initialCount} reservasi · Hal {currentPage} dari {initialTotalPages}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => navigate({ page: currentPage - 1 })}
                disabled={currentPage <= 1 || isPending}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500
                           hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={() => navigate({ page: currentPage + 1 })}
                disabled={currentPage >= initialTotalPages || isPending}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500
                           hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
