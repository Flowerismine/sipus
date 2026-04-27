'use client'

// app/(dashboard)/admin/books/_components/BookDetailClient.jsx
// Client portion dari halaman detail buku:
// tombol Edit (buka modal) & Hapus (konfirmasi dialog)

import { useState, useTransition } from 'react'
import { useRouter }      from 'next/navigation'
import { Pencil, Trash2, Loader2, AlertTriangle, X } from 'lucide-react'
import { deleteBook }     from '@/lib/actions/books'
import BookFormModal      from './BookFormModal'

// ── Confirm dialog hapus ──────────────────────────────────────────────────────

function DeleteConfirmDialog({ title, onConfirm, onCancel, isPending }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} aria-hidden />
      <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-red-100">
            <AlertTriangle size={18} className="text-red-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Hapus Buku?</h3>
            <p className="text-xs text-slate-500 mt-0.5">Tindakan ini tidak dapat diurungkan</p>
          </div>
        </div>

        <p className="text-sm text-slate-600 bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
          "<span className="font-semibold">{title}</span>" akan dihapus permanen dari sistem.
        </p>

        <p className="mt-3 text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2 border border-amber-200">
          ⚠️ Buku tidak bisa dihapus jika masih ada peminjaman aktif.
        </p>

        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onCancel}
            disabled={isPending}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors disabled:opacity-60"
          >
            {isPending
              ? <><Loader2 size={13} className="animate-spin" /> Menghapus…</>
              : <><Trash2 size={13} /> Hapus Buku</>
            }
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Komponen utama ────────────────────────────────────────────────────────────

export default function BookDetailClient({ bookId, bookTitle, isAdmin, defaultValues }) {
  const router = useRouter()
  const [editOpen,   setEditOpen]   = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [isPending, startTransition]  = useTransition()

  const handleDelete = () => {
    setDeleteError('')
    startTransition(async () => {
      const { success, error } = await deleteBook(bookId)
      if (!success) {
        setDeleteError(error ?? 'Gagal menghapus buku')
        return
      }
      setDeleteOpen(false)
      router.push('/admin/books')
      router.refresh()
    })
  }

  const handleSaved = () => {
    setEditOpen(false)
    router.refresh()   // revalidatePath sudah dipanggil di Server Action
  }

  return (
    <>
      {/* Tombol aksi */}
      <div className="flex flex-shrink-0 gap-2">
        <button
          onClick={() => setEditOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm"
        >
          <Pencil size={14} /> Edit
        </button>

        {isAdmin && (
          <button
            onClick={() => { setDeleteError(''); setDeleteOpen(true) }}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100 transition-colors"
          >
            <Trash2 size={14} /> Hapus
          </button>
        )}
      </div>

      {/* Error hapus (inline, jika dialog sudah ditutup) */}
      {deleteError && !deleteOpen && (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-xl bg-red-600 px-4 py-3 text-sm text-white shadow-lg">
          <AlertTriangle size={15} />
          {deleteError}
          <button onClick={() => setDeleteError('')} className="ml-1 hover:text-red-200">
            <X size={13} />
          </button>
        </div>
      )}

      {/* Modal edit */}
      <BookFormModal
        isOpen       = {editOpen}
        onClose      = {() => setEditOpen(false)}
        onSaved      = {handleSaved}
        defaultValues= {defaultValues}
        categories   = {[]}
      />

      {/* Dialog konfirmasi hapus */}
      {deleteOpen && (
        <DeleteConfirmDialog
          title     = {bookTitle}
          onConfirm = {handleDelete}
          onCancel  = {() => { setDeleteOpen(false); setDeleteError('') }}
          isPending = {isPending}
        />
      )}

      {/* Error hapus di dalam dialog */}
      {deleteOpen && deleteError && (
        <div className="fixed bottom-4 right-4 z-[60] flex items-center gap-3 rounded-xl bg-red-600 px-4 py-3 text-sm text-white shadow-lg">
          <AlertTriangle size={15} />
          {deleteError}
        </div>
      )}
    </>
  )
}
