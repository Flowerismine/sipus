'use client'

// app/(dashboard)/admin/books/_components/BooksClient.jsx
// Layer interaktif: search, filter, tabel buku, tombol aksi, modal tambah/edit

import { useState, useTransition, useCallback } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  Plus, Search, SlidersHorizontal, Eye, Pencil,
  BookOpen, ChevronLeft, ChevronRight, X,
  ArrowUpDown, Loader2,
} from 'lucide-react'
import { cn, truncate, formatDate }   from '@/lib/utils'
import { Badge, StockBadge }          from '@/components/ui/Badge'
import Pagination                     from '@/components/ui/Pagination'
import BookFormModal                   from './BookFormModal'

// ── Helper: update URL searchParam ───────────────────────────────────────────

function useFilterNav() {
  const router      = useRouter()
  const pathname    = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const navigate = useCallback((updates) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (value === '' || value === null || value === undefined) {
        params.delete(key)
      } else {
        params.set(key, String(value))
      }
    }
    // Reset ke page 1 saat filter berubah
    if (!('page' in updates)) params.set('page', '1')
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }, [router, pathname, searchParams])

  return { navigate, isPending }
}

// ── Sub-komponen: CoverThumb ──────────────────────────────────────────────────

function CoverThumb({ src, title }) {
  return (
    <div className="h-12 w-9 flex-shrink-0 overflow-hidden rounded-md bg-gradient-to-br from-blue-100 to-indigo-100 shadow-sm">
      {src ? (
        <img src={src} alt={title} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <BookOpen size={14} className="text-blue-300" />
        </div>
      )}
    </div>
  )
}

// ── Sub-komponen: StockStatus badge ──────────────────────────────────────────

function StockStatus({ stock }) {
  if (stock === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-600 ring-1 ring-red-200">
        <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
        Habis
      </span>
    )
  }
  if (stock <= 2) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Terbatas
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Tersedia
    </span>
  )
}

// ── Komponen utama ────────────────────────────────────────────────────────────

export default function BooksClient({
  initialBooks,
  initialCount,
  initialTotalPages,
  categories,
  currentPage,
  currentSearch,
  currentCategory,
  currentStatus,
}) {
  const { navigate, isPending } = useFilterNav()

  // Modal state
  const [modalOpen, setModalOpen]   = useState(false)
  const [editBook,  setEditBook]    = useState(null)   // null = tambah, obj = edit

  // Local search (debounce saat blur / Enter)
  const [localSearch, setLocalSearch] = useState(currentSearch)

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    navigate({ search: localSearch })
  }

  const clearSearch = () => {
    setLocalSearch('')
    navigate({ search: '' })
  }

  const openAdd  = ()      => { setEditBook(null);  setModalOpen(true) }
  const openEdit = (book)  => { setEditBook(book);  setModalOpen(true) }
  const closeModal = ()    => { setModalOpen(false); setEditBook(null)  }

  // Setelah save, tutup modal & refresh (server re-fetch via revalidatePath)
  const handleSaved = () => {
    closeModal()
    navigate({})   // trigger router.push ke URL yang sama → re-fetch
  }

  const STATUS_OPTIONS = [
    { value: 'all',       label: 'Semua Status' },
    { value: 'available', label: 'Tersedia'      },
    { value: 'empty',     label: 'Habis'         },
  ]

  return (
    <>
      {/* ── Toolbar: search + filter + tombol tambah ─────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

        {/* Kiri: search + filter */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={localSearch}
              onChange={e => setLocalSearch(e.target.value)}
              placeholder="Cari judul, penulis, ISBN…"
              className="
                w-full sm:w-72 rounded-xl border border-slate-200 bg-white
                py-2 pl-8.5 pr-8 text-sm text-slate-700 placeholder-slate-400
                focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-300
                transition-all
              "
            />
            {localSearch && (
              <button type="button" onClick={clearSearch} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X size={13} />
              </button>
            )}
          </form>

          {/* Filter kategori */}
          <div className="relative">
            <SlidersHorizontal size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select
              value={currentCategory}
              onChange={e => navigate({ category: e.target.value })}
              className="
                appearance-none rounded-xl border border-slate-200 bg-white
                py-2 pl-8 pr-6 text-sm text-slate-700
                focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-300
                transition-all cursor-pointer
              "
            >
              <option value="">Semua Kategori</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Filter status */}
          <select
            value={currentStatus}
            onChange={e => navigate({ status: e.target.value })}
            className="
              appearance-none rounded-xl border border-slate-200 bg-white
              py-2 px-3 text-sm text-slate-700
              focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-300
              transition-all cursor-pointer
            "
          >
            {STATUS_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {/* Kanan: tombol tambah */}
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-blue-200 hover:bg-blue-700 active:bg-blue-800 transition-colors flex-shrink-0"
        >
          <Plus size={15} />
          Tambah Buku
        </button>
      </div>

      {/* ── Tabel buku ───────────────────────────────────── */}
      <div className={cn('overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm', isPending && 'opacity-60 pointer-events-none')}>

        {/* Loading overlay */}
        {isPending && (
          <div className="absolute inset-0 z-10 flex items-center justify-center">
            <Loader2 size={24} className="animate-spin text-blue-500" />
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                {[
                  { label: 'Buku',      w: '' },
                  { label: 'Kategori',  w: 'w-32' },
                  { label: 'ISBN',      w: 'w-36' },
                  { label: 'Rak',       w: 'w-24' },
                  { label: 'Stok',      w: 'w-28' },
                  { label: 'Status',    w: 'w-28' },
                  { label: '',          w: 'w-24' },
                ].map(({ label, w }) => (
                  <th key={label} className={cn(
                    'px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-500',
                    w
                  )}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {initialBooks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-slate-400">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                        <BookOpen size={26} strokeWidth={1.5} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-600">Tidak ada buku ditemukan</p>
                        <p className="text-xs text-slate-400 mt-0.5">Coba ubah filter atau tambah buku baru</p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                initialBooks.map(book => (
                  <tr key={book.id} className="group hover:bg-blue-50/30 transition-colors duration-100">

                    {/* Buku */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <CoverThumb src={book.cover_url} title={book.title} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate max-w-[240px]">
                            {book.title}
                          </p>
                          <p className="text-xs text-slate-400 truncate max-w-[240px]">
                            {book.author}
                            {book.year ? ` · ${book.year}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Kategori */}
                    <td className="px-4 py-3">
                      {book.book_categories?.name
                        ? <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{book.book_categories.name}</span>
                        : <span className="text-slate-300 text-xs">—</span>
                      }
                    </td>

                    {/* ISBN */}
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-slate-500">
                        {book.isbn || <span className="text-slate-300">—</span>}
                      </span>
                    </td>

                    {/* Rak */}
                    <td className="px-4 py-3">
                      {book.rack_location
                        ? <span className="rounded-lg bg-indigo-50 px-2 py-0.5 font-mono text-xs font-medium text-indigo-700">{book.rack_location}</span>
                        : <span className="text-slate-300 text-xs">—</span>
                      }
                    </td>

                    {/* Stok */}
                    <td className="px-4 py-3">
                      <span className="text-sm font-semibold text-slate-700">
                        {book.stock}
                        <span className="text-xs font-normal text-slate-400"> / {book.total_stock}</span>
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <StockStatus stock={book.stock} />
                    </td>

                    {/* Aksi */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link
                          href={`/admin/books/${book.id}`}
                          title="Lihat detail"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                        >
                          <Eye size={14} />
                        </Link>
                        <button
                          onClick={() => openEdit(book)}
                          title="Edit buku"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-blue-100 hover:text-blue-700 transition-colors"
                        >
                          <Pencil size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination ──────────────────────────────────── */}
        {initialTotalPages > 1 && (
          <Pagination
            currentPage  = {currentPage}
            totalPages   = {initialTotalPages}
            totalCount   = {initialCount}
            pageSize     = {10}
            onPageChange = {(p) => navigate({ page: p })}
          />
        )}
      </div>

      {/* ── Modal Tambah / Edit ───────────────────────────── */}
      <BookFormModal
        isOpen       = {modalOpen}
        onClose      = {closeModal}
        onSaved      = {handleSaved}
        defaultValues= {editBook}
        categories   = {categories}
      />
    </>
  )
}
