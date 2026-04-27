'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Upload, X } from 'lucide-react'
import { BOOK_CATEGORIES } from '@/lib/constants'

const currentYear = new Date().getFullYear()

const bookSchema = z.object({
  title:         z.string().min(1, 'Judul wajib diisi').max(500),
  author:        z.string().min(1, 'Penulis wajib diisi').max(300),
  publisher:     z.string().max(300).optional().or(z.literal('')),
  year:          z.coerce.number()
                   .min(1000, 'Tahun tidak valid')
                   .max(currentYear + 1, `Tahun maksimal ${currentYear + 1}`)
                   .optional()
                   .or(z.literal('')),
  isbn:          z.string().max(20).optional().or(z.literal('')),
  category_id:   z.string().uuid('Pilih kategori').optional().or(z.literal('')),
  description:   z.string().max(2000).optional().or(z.literal('')),
  rack_location: z.string().max(50).optional().or(z.literal('')),
  total_stock:   z.coerce.number().min(1, 'Minimal 1 eksemplar').max(9999),
  cover_url:     z.string().url('URL tidak valid').optional().or(z.literal('')),
})

export default function BookForm({ defaultValues, categories = [], onSubmit, loading }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(bookSchema),
    defaultValues: {
      title: '', author: '', publisher: '', year: '',
      isbn: '', category_id: '', description: '',
      rack_location: '', total_stock: 1, cover_url: '',
      ...defaultValues,
    },
  })

  useEffect(() => {
    if (defaultValues) reset({ ...defaultValues })
  }, [defaultValues, reset])

  const Field = ({ name, label, required, children, hint }) => (
    <div>
      <label className="label" htmlFor={name}>
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {hint && !errors[name] && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
      {errors[name] && <p className="error-text">{errors[name].message}</p>}
    </div>
  )

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Row: Judul */}
      <Field name="title" label="Judul Buku" required>
        <input id="title" className={`input ${errors.title ? 'input-error' : ''}`}
          placeholder="Masukkan judul buku" {...register('title')} />
      </Field>

      {/* Row: Penulis & Penerbit */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field name="author" label="Penulis" required>
          <input id="author" className={`input ${errors.author ? 'input-error' : ''}`}
            placeholder="Nama penulis" {...register('author')} />
        </Field>
        <Field name="publisher" label="Penerbit">
          <input id="publisher" className="input"
            placeholder="Nama penerbit" {...register('publisher')} />
        </Field>
      </div>

      {/* Row: Tahun, ISBN, Kategori */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field name="year" label="Tahun Terbit">
          <input id="year" type="number" className={`input ${errors.year ? 'input-error' : ''}`}
            placeholder={String(currentYear)} {...register('year')} />
        </Field>
        <Field name="isbn" label="ISBN" hint="10 atau 13 digit">
          <input id="isbn" className="input"
            placeholder="978-xxx-xxx-xx-x" {...register('isbn')} />
        </Field>
        <Field name="category_id" label="Kategori">
          <select id="category_id" className="input" {...register('category_id')}>
            <option value="">— Pilih kategori —</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </Field>
      </div>

      {/* Deskripsi */}
      <Field name="description" label="Deskripsi / Sinopsis">
        <textarea id="description" rows={4}
          className="input resize-none"
          placeholder="Tuliskan sinopsis atau deskripsi singkat buku..."
          {...register('description')} />
      </Field>

      {/* Row: Lokasi Rak & Total Stok */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field name="rack_location" label="Lokasi Rak" hint="Contoh: R1-A3, R2-B1">
          <input id="rack_location" className="input"
            placeholder="R1-A1" {...register('rack_location')} />
        </Field>
        <Field name="total_stock" label="Jumlah Eksemplar" required>
          <input id="total_stock" type="number" min={1}
            className={`input ${errors.total_stock ? 'input-error' : ''}`}
            {...register('total_stock')} />
        </Field>
      </div>

      {/* Cover URL */}
      <Field name="cover_url" label="URL Sampul Buku" hint="Link gambar sampul (JPEG, PNG, WebP)">
        <input id="cover_url" className={`input ${errors.cover_url ? 'input-error' : ''}`}
          placeholder="https://example.com/cover.jpg"
          {...register('cover_url')} />
      </Field>

      {/* Submit */}
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-secondary" onClick={() => reset()}>
          Reset
        </button>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Menyimpan...
            </span>
          ) : defaultValues ? 'Simpan Perubahan' : 'Tambah Buku'}
        </button>
      </div>
    </form>
  )
}
