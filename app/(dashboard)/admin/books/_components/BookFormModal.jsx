'use client'
import toast from 'react-hot-toast'

// app/(dashboard)/admin/books/_components/BookFormModal.jsx
// Modal Tambah / Edit Buku — react-hook-form + zod + Server Action

import { useEffect, useState, useTransition } from 'react'
import { useForm }          from 'react-hook-form'
import { zodResolver }      from '@hookform/resolvers/zod'
import { z }                from 'zod'
import { X, BookOpen, Loader2, ImageIcon, Save, AlertCircle } from 'lucide-react'
import { cn }               from '@/lib/utils'
import { createBook, updateBook } from '@/lib/actions/books'
import { BOOK_CATEGORIES }  from '@/lib/constants'

// ── Skema validasi ────────────────────────────────────────────────────────────

const currentYear = new Date().getFullYear()

const bookSchema = z.object({
  title:         z.string().min(1, 'Judul wajib diisi').max(500, 'Judul terlalu panjang'),
  author:        z.string().min(1, 'Penulis wajib diisi').max(300),
  publisher:     z.string().max(300).optional().or(z.literal('')),
  year:          z.preprocess(
                   val => (val === '' ? undefined : Number(val)),
                   z.number()
                     .min(1000, 'Tahun tidak valid')
                     .max(currentYear + 1, `Tahun max ${currentYear + 1}`)
                     .optional()
                 ),
  isbn:          z.string().max(20, 'ISBN maks 20 karakter').optional().or(z.literal('')),
  category_id:   z.string().optional().or(z.literal('')),
  description:   z.string().max(2000, 'Deskripsi maks 2000 karakter').optional().or(z.literal('')),
  rack_location: z.string().max(50, 'Lokasi rak maks 50 karakter').optional().or(z.literal('')),
  total_stock:   z.preprocess(
                   val => Number(val),
                   z.number().min(1, 'Minimal 1 eksemplar').max(9999)
                 ),
  cover_url:     z.string()
                   .url('URL cover tidak valid')
                   .optional()
                   .or(z.literal('')),
})

// ── Helper field wrapper ──────────────────────────────────────────────────────

function Field({ label, required, error, hint, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
      {error && (
        <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-red-600">
          <AlertCircle size={10} /> {error}
        </p>
      )}
    </div>
  )
}

// ── Input styles ──────────────────────────────────────────────────────────────

const inputCls = (hasError) => cn(
  'w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400',
  'focus:outline-none focus:ring-1 transition-all duration-150',
  hasError
    ? 'border-red-300 focus:border-red-400 focus:ring-red-300'
    : 'border-slate-200 focus:border-blue-400 focus:ring-blue-300',
)

// ── Komponen utama ────────────────────────────────────────────────────────────

export default function BookFormModal({ isOpen, onClose, onSaved, defaultValues, categories = [] }) {
  const isEdit = Boolean(defaultValues?.id)
  const [serverError, setServerError] = useState('')
  const [isPending, startTransition]  = useTransition()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(bookSchema),
    defaultValues: {
      title: '', author: '', publisher: '', year: '',
      isbn: '', category_id: '', description: '',
      rack_location: '', total_stock: 1, cover_url: '',
    },
  })

  // Isi form saat edit
  useEffect(() => {
    if (isOpen) {
      reset(defaultValues
        ? {
            title:         defaultValues.title         ?? '',
            author:        defaultValues.author         ?? '',
            publisher:     defaultValues.publisher      ?? '',
            year:          defaultValues.year           ?? '',
            isbn:          defaultValues.isbn           ?? '',
            category_id:   defaultValues.category_id   ?? '',
            description:   defaultValues.description    ?? '',
            rack_location: defaultValues.rack_location  ?? '',
            total_stock:   defaultValues.total_stock    ?? 1,
            cover_url:     defaultValues.cover_url      ?? '',
          }
        : {
            title: '', author: '', publisher: '', year: '',
            isbn: '', category_id: '', description: '',
            rack_location: '', total_stock: 1, cover_url: '',
          }
      )
      setServerError('')
    }
  }, [isOpen, defaultValues, reset])

  // Tutup dengan Escape
  useEffect(() => {
    if (!isOpen) return
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [isOpen, onClose])

  const onSubmit = (data) => {
    setServerError('')
    startTransition(async () => {
      const result = isEdit
        ? await updateBook(defaultValues.id, data)
        : await createBook(data)

      if (result.error) {
        toast.error(result.error)
        setServerError(result.error)
        return
      }
      onSaved()
    })
  }

  const coverUrl = watch('cover_url')

  // Daftar kategori: gabungkan dari konstanta + dari DB
  const allCategories = [...new Set([...BOOK_CATEGORIES, ...categories])].sort()

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-6">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />

      {/* Panel */}
      <div className="relative z-10 my-4 w-full max-w-2xl rounded-2xl bg-white shadow-2xl shadow-slate-300/50">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
              <BookOpen size={18} className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">
                {isEdit ? 'Edit Buku' : 'Tambah Buku Baru'}
              </h2>
              <p className="text-xs text-slate-400">
                {isEdit ? `ID: ${defaultValues.id.slice(0, 8)}…` : 'Isi formulir di bawah ini'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">

            {/* Error server */}
            {serverError && (
              <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-4 py-3">
                <AlertCircle size={15} className="text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{serverError}</p>
              </div>
            )}

            {/* ── Judul ── */}
            <Field label="Judul Buku" required error={errors.title?.message}>
              <input
                {...register('title')}
                placeholder="Masukkan judul buku lengkap"
                className={inputCls(!!errors.title)}
              />
            </Field>

            {/* ── Penulis & Penerbit ── */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Penulis" required error={errors.author?.message}>
                <input
                  {...register('author')}
                  placeholder="Nama penulis"
                  className={inputCls(!!errors.author)}
                />
              </Field>
              <Field label="Penerbit" error={errors.publisher?.message}>
                <input
                  {...register('publisher')}
                  placeholder="Nama penerbit"
                  className={inputCls(!!errors.publisher)}
                />
              </Field>
            </div>

            {/* ── Tahun, ISBN, Kategori ── */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Tahun Terbit" error={errors.year?.message}>
                <input
                  {...register('year')}
                  type="number"
                  placeholder={String(currentYear)}
                  min={1000}
                  max={currentYear + 1}
                  className={inputCls(!!errors.year)}
                />
              </Field>

              <Field label="ISBN" error={errors.isbn?.message}>
                <input
                  {...register('isbn')}
                  placeholder="978-xxx-xxx-xxx-x"
                  className={inputCls(!!errors.isbn)}
                />
              </Field>

              <Field label="Kategori" error={errors.category_id?.message}>
                <select {...register('category_id')} className={inputCls(!!errors.category_id)}>
                  <option value="">— Pilih Kategori —</option>
                  {allCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </Field>
            </div>

            {/* ── Deskripsi ── */}
            <Field label="Deskripsi / Sinopsis" error={errors.description?.message}
              hint="Maks. 2000 karakter">
              <textarea
                {...register('description')}
                rows={3}
                placeholder="Ringkasan isi buku (opsional)"
                className={cn(inputCls(!!errors.description), 'resize-none')}
              />
            </Field>

            {/* ── Lokasi rak & Stok ── */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Lokasi Rak" error={errors.rack_location?.message}
                hint="Contoh: A-01, B-12">
                <input
                  {...register('rack_location')}
                  placeholder="A-01"
                  className={inputCls(!!errors.rack_location)}
                />
              </Field>

              <Field label="Jumlah Eksemplar (Total Stok)" required error={errors.total_stock?.message}
                hint={isEdit ? 'Delta stok akan disesuaikan otomatis' : 'Stok awal = jumlah ini'}>
                <input
                  {...register('total_stock')}
                  type="number"
                  min={1}
                  max={9999}
                  className={inputCls(!!errors.total_stock)}
                />
              </Field>
            </div>

            {/* ── Cover URL ── */}
            <Field label="URL Cover Buku" error={errors.cover_url?.message}
              hint="Link gambar dari internet (opsional)">
              <div className="flex gap-3">
                <input
                  {...register('cover_url')}
                  type="url"
                  placeholder="https://example.com/cover.jpg"
                  className={cn(inputCls(!!errors.cover_url), 'flex-1')}
                />
                {/* Preview cover */}
                <div className="h-10 w-8 flex-shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  {coverUrl && !errors.cover_url ? (
                    <img src={coverUrl} alt="preview" className="h-full w-full object-cover" onError={() => {}} />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <ImageIcon size={12} className="text-slate-300" />
                    </div>
                  )}
                </div>
              </div>
            </Field>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 active:bg-blue-800 transition-colors disabled:opacity-60"
            >
              {isPending
                ? <><Loader2 size={14} className="animate-spin" /> Menyimpan…</>
                : <><Save size={14} /> {isEdit ? 'Simpan Perubahan' : 'Tambah Buku'}</>
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
