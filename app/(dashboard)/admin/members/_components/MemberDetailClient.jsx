'use client'

// app/(dashboard)/admin/members/_components/MemberDetailClient.jsx
// Tombol interaktif di halaman detail anggota: Edit, Blokir/Aktifkan, Hapus

import { useState, useTransition } from 'react'
import { useRouter }               from 'next/navigation'
import {
  Pencil, Trash2, ShieldAlert, ShieldCheck, UserMinus,
  Loader2, AlertTriangle, X,
} from 'lucide-react'
import { cn }                        from '@/lib/utils'
import { toggleMemberStatus, deleteMember } from '@/lib/actions/members'
import MemberFormModal               from './MemberFormModal'

// ── Dialog Konfirmasi ─────────────────────────────────────────────────────────

function ConfirmDialog({ isOpen, title, message, confirmLabel, confirmCls, onConfirm, onCancel, isPending }) {
  if (!isOpen) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} aria-hidden />
      <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white shadow-2xl p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 mb-4">
          <AlertTriangle size={22} className="text-red-600" />
        </div>
        <h3 className="text-base font-bold text-slate-800 mb-1">{title}</h3>
        <p className="text-sm text-slate-500 mb-6">{message}</p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={isPending}
            className="flex-1 rounded-xl border border-slate-200 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            disabled={isPending}
            className={cn(
              'flex-1 inline-flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium text-white transition-colors disabled:opacity-60',
              confirmCls
            )}
          >
            {isPending ? <Loader2 size={14} className="animate-spin" /> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Komponen utama ────────────────────────────────────────────────────────────

export default function MemberDetailClient({ member, isAdmin }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error,      setError]       = useState('')

  // Modal states
  const [editOpen,   setEditOpen]   = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [blockOpen,  setBlockOpen]  = useState(false)

  const currentStatus  = member.status
  const isBlocked      = currentStatus === 'blocked'
  const isActive       = currentStatus === 'active'

  // Toggle status: aktif → nonaktif, nonaktif → aktif, diblokir → aktif
  const nextStatus = isActive ? 'inactive' : 'active'
  const blockLabel = isBlocked ? 'Aktifkan Kembali' : isActive ? 'Blokir Anggota' : 'Aktifkan'

  const handleToggleStatus = () => {
    setError('')
    startTransition(async () => {
      const target = isBlocked ? 'active' : (isActive ? 'blocked' : 'active')
      const res = await toggleMemberStatus(member.id, target)
      if (res.error) { setError(res.error); return }
      setBlockOpen(false)
      router.refresh()
    })
  }

  const handleDelete = () => {
    setError('')
    startTransition(async () => {
      const res = await deleteMember(member.id)
      if (res.error) { setError(res.error); setDeleteOpen(false); return }
      router.push('/admin/members')
    })
  }

  const handleEditSaved = () => {
    setEditOpen(false)
    router.refresh()
  }

  return (
    <>
      {/* Error banner */}
      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-4 py-3">
          <AlertTriangle size={15} className="text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700 flex-1">{error}</p>
          <button onClick={() => setError('')} className="text-red-400 hover:text-red-600">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Tombol aksi */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Edit */}
        <button
          onClick={() => setEditOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Pencil size={13} />
          Edit
        </button>

        {/* Blokir / Aktifkan */}
        {(isAdmin || !isBlocked) && (
          <button
            onClick={() => setBlockOpen(true)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors',
              isBlocked
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : isActive
                ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            )}
          >
            {isBlocked
              ? <ShieldCheck size={13} />
              : isActive
              ? <ShieldAlert size={13} />
              : <ShieldCheck size={13} />
            }
            {blockLabel}
          </button>
        )}

        {/* Hapus — hanya admin */}
        {isAdmin && (
          <button
            onClick={() => setDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100 transition-colors"
          >
            <Trash2 size={13} />
            Hapus
          </button>
        )}
      </div>

      {/* Modal edit */}
      <MemberFormModal
        isOpen        = {editOpen}
        onClose       = {() => setEditOpen(false)}
        onSaved       = {handleEditSaved}
        defaultValues = {member}
      />

      {/* Dialog blokir/aktifkan */}
      <ConfirmDialog
        isOpen       = {blockOpen}
        title        = {isBlocked ? 'Aktifkan Anggota?' : isActive ? 'Blokir Anggota?' : 'Aktifkan Anggota?'}
        message      = {
          isBlocked
            ? `${member.name} akan diaktifkan kembali dan dapat meminjam buku.`
            : isActive
            ? `${member.name} tidak dapat meminjam buku selama diblokir. Lanjutkan?`
            : `${member.name} akan diaktifkan dan dapat meminjam buku kembali.`
        }
        confirmLabel = {blockLabel}
        confirmCls   = {isActive && !isBlocked ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}
        onConfirm    = {handleToggleStatus}
        onCancel     = {() => setBlockOpen(false)}
        isPending    = {isPending}
      />

      {/* Dialog hapus */}
      <ConfirmDialog
        isOpen       = {deleteOpen}
        title        = "Hapus Anggota?"
        message      = {`Data ${member.name} dan akun loginnya akan dihapus permanen. Aksi ini tidak bisa dibatalkan.`}
        confirmLabel = "Ya, Hapus"
        confirmCls   = "bg-red-600 hover:bg-red-700"
        onConfirm    = {handleDelete}
        onCancel     = {() => setDeleteOpen(false)}
        isPending    = {isPending}
      />
    </>
  )
}
