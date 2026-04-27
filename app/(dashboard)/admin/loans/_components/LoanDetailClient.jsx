'use client'

// app/(dashboard)/admin/loans/_components/LoanDetailClient.jsx
// Tombol aksi di halaman detail: Kembalikan, Tandai Hilang, Perbarui Status

import { useState, useTransition } from 'react'
import { useRouter }               from 'next/navigation'
import {
  RotateCcw, BookX, CheckCircle2,
  Loader2, AlertTriangle, X,
} from 'lucide-react'
import { cn }                  from '@/lib/utils'
import { updateLoanStatus }    from '@/lib/actions/loans'

// ── Dialog ────────────────────────────────────────────────────────────────────

function ActionDialog({ isOpen, title, message, note, confirmLabel, confirmCls, onConfirm, onCancel, isPending, error }) {
  if (!isOpen) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <h3 className="text-base font-bold text-slate-800 mb-1">{title}</h3>
        <p className="text-sm text-slate-500 mb-3">{message}</p>
        {note && (
          <p className="mb-4 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
            {note}
          </p>
        )}
        {error && (
          <p className="mb-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{error}</p>
        )}
        <div className="flex gap-3">
          <button onClick={onCancel} disabled={isPending}
            className="flex-1 rounded-xl border border-slate-200 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50">
            Batal
          </button>
          <button onClick={onConfirm} disabled={isPending}
            className={cn('flex-1 inline-flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium text-white transition-colors disabled:opacity-60', confirmCls)}>
            {isPending ? <Loader2 size={13} className="animate-spin" /> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Komponen utama ────────────────────────────────────────────────────────────

export default function LoanDetailClient({ loan }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError]   = useState('')
  const [dialog, setDialog] = useState(null) // null | 'return' | 'lost'

  const isActive = ['active', 'overdue'].includes(loan.status)
  const isDone   = ['returned', 'lost'].includes(loan.status)

  if (isDone) {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
        <CheckCircle2 size={14} className="text-slate-400" />
        <span className="text-sm text-slate-500 font-medium">Selesai</span>
      </div>
    )
  }

  const handleAction = (status) => {
    setError('')
    startTransition(async () => {
      const res = await updateLoanStatus(loan.id, status)
      if (res.error) { setError(res.error); return }
      setDialog(null)
      router.refresh()
    })
  }

  return (
    <>
      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2 mb-2">
          <AlertTriangle size={13} className="text-red-500 flex-shrink-0" />
          <p className="text-xs text-red-700 flex-1">{error}</p>
          <button onClick={() => setError('')}><X size={12} className="text-red-400" /></button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {isActive && (
          <>
            <button
              onClick={() => setDialog('return')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors shadow-sm shadow-emerald-200"
            >
              <RotateCcw size={13} />
              Kembalikan Buku
            </button>
            <button
              onClick={() => setDialog('lost')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <BookX size={13} />
              Tandai Hilang
            </button>
          </>
        )}
      </div>

      <ActionDialog
        isOpen       = {dialog === 'return'}
        title        = "Konfirmasi Pengembalian"
        message      = "Stok buku akan bertambah +1 dan status peminjaman berubah menjadi 'Dikembalikan'."
        confirmLabel = "Konfirmasi Kembali"
        confirmCls   = "bg-emerald-600 hover:bg-emerald-700"
        onConfirm    = {() => handleAction('returned')}
        onCancel     = {() => setDialog(null)}
        isPending    = {isPending}
        error        = {error}
      />

      <ActionDialog
        isOpen       = {dialog === 'lost'}
        title        = "Tandai Buku Hilang?"
        message      = "Status peminjaman akan berubah menjadi 'Hilang'."
        note         = "⚠ Stok buku tidak akan dikembalikan karena buku dinyatakan hilang. Pertimbangkan menambah denda untuk anggota."
        confirmLabel = "Tandai Hilang"
        confirmCls   = "bg-slate-700 hover:bg-slate-800"
        onConfirm    = {() => handleAction('lost')}
        onCancel     = {() => setDialog(null)}
        isPending    = {isPending}
        error        = {error}
      />
    </>
  )
}
