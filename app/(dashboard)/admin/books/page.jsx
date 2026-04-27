// app/(dashboard)/admin/books/page.jsx
// Halaman Katalog Buku — Server Component
// Filter & pagination via URL searchParams (SEO-friendly, shareable link)

import { Suspense }          from 'react'
import { requireStaff }      from '@/lib/auth'
import { getBooks, getCategories } from '@/lib/actions/books'
import BooksClient           from './_components/BooksClient'
import { BookOpen }          from 'lucide-react'

export const metadata = { title: 'Katalog Buku | SIPUS' }

// Konfigurasi agar selalu fresh (tidak di-cache)
export const dynamic = 'force-dynamic'

export default async function BooksPage({ searchParams }) {
  await requireStaff()

  // ── Baca searchParams ──────────────────────────────────────
  const page     = Math.max(1, parseInt(searchParams?.page     ?? '1'))
  const search   = searchParams?.search   ?? ''
  const category = searchParams?.category ?? ''
  const status   = searchParams?.status   ?? 'all'   // 'all' | 'available' | 'empty'

  // ── Fetch data paralel ─────────────────────────────────────
  const [booksResult, categoriesResult] = await Promise.all([
    getBooks({ search, category, status, page, pageSize: 10 }),
    getCategories(),
  ])

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
            <BookOpen size={16} className="text-blue-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 font-display">Katalog Buku</h1>
        </div>
        <p className="text-sm text-slate-500">
          {booksResult.count.toLocaleString('id-ID')} judul buku dalam koleksi perpustakaan
        </p>
      </div>

      {/* Client layer — search, filter, tabel, modal */}
      <Suspense fallback={<div className="h-96 rounded-xl bg-white animate-pulse" />}>
        <BooksClient
          initialBooks      = {booksResult.data}
          initialCount      = {booksResult.count}
          initialTotalPages = {booksResult.totalPages}
          categories        = {categoriesResult.data}
          currentPage       = {page}
          currentSearch     = {search}
          currentCategory   = {category}
          currentStatus     = {status}
        />
      </Suspense>
    </div>
  )
}
