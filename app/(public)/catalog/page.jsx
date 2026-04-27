'use client'

// ============================================================
// app/(public)/catalog/page.jsx
// Katalog Lengkap OPAC — pencarian real-time, filter sidebar,
// grid/list toggle, pagination
// ============================================================

import { useState, useEffect, useCallback, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useDebounce } from '@/hooks/useDebounce'
import {
  Search,
  LayoutGrid,
  List,
  SlidersHorizontal,
  BookOpen,
  X,
  ChevronLeft,
  ChevronRight,
  Filter,
  Tag,
  Calendar,
  CheckCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react'

const PAGE_SIZE = 12

// ─── Cover placeholder ─────────────────────────────────────
function CoverPlaceholder({ title }) {
  const colors = [
    'from-blue-400 to-blue-600',
    'from-emerald-400 to-emerald-600',
    'from-violet-400 to-violet-600',
    'from-amber-400 to-amber-600',
    'from-rose-400 to-rose-600',
    'from-cyan-400 to-cyan-600',
  ]
  const color = colors[(title?.charCodeAt(0) || 0) % colors.length]
  return (
    <div className={`w-full h-full bg-gradient-to-br ${color} flex items-center justify-center`}>
      <BookOpen size={28} className="text-white/60" />
    </div>
  )
}

// ─── Status Badge ──────────────────────────────────────────
function StatusBadge({ stock, totalStock }) {
  if (stock >= totalStock)
    return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700"><span className="w-1.5 h-1.5 rounded-full bg-green-500" />Tersedia</span>
  if (stock > 0)
    return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700"><span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />Sebagian</span>
  return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700"><span className="w-1.5 h-1.5 rounded-full bg-red-500" />Habis</span>
}

// ─── Book Grid Card ────────────────────────────────────────
function BookGridCard({ book }) {
  return (
    <Link
      href={`/catalog/${book.id}`}
      className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-primary-200 overflow-hidden transition-all duration-200"
    >
      {/* Cover */}
      <div className="relative h-52 bg-gray-100 overflow-hidden">
        {book.cover_url ? (
          <>
            <img
              src={book.cover_url}
              alt={book.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                e.target.style.display = 'none'
                e.target.nextElementSibling && (e.target.nextElementSibling.style.display = 'flex')
              }}
            />
            <div style={{ display: 'none' }} className="w-full h-full absolute inset-0">
              <CoverPlaceholder title={book.title} />
            </div>
          </>
        ) : (
          <CoverPlaceholder title={book.title} />
        )}
        <div className="absolute top-2 left-2">
          <StatusBadge stock={book.stock} totalStock={book.total_stock} />
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 text-sm leading-snug line-clamp-2 group-hover:text-primary-700 transition-colors mb-1">
          {book.title}
        </h3>
        <p className="text-xs text-gray-500 truncate mb-2">{book.author}</p>
        <div className="flex items-center justify-between">
          {book.book_categories?.name && (
            <span className="inline-block px-2 py-0.5 bg-primary-50 text-primary-700 text-[11px] font-medium rounded-full truncate max-w-[100px]">
              {book.book_categories.name}
            </span>
          )}
          {book.year && (
            <span className="text-[11px] text-gray-400">{book.year}</span>
          )}
        </div>
      </div>
    </Link>
  )
}

// ─── Book List Row ─────────────────────────────────────────
function BookListRow({ book }) {
  return (
    <Link
      href={`/catalog/${book.id}`}
      className="group flex gap-4 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-primary-200 p-4 transition-all duration-200"
    >
      {/* Thumbnail */}
      <div className="w-14 h-20 rounded-lg overflow-hidden bg-gray-100 shrink-0">
        {book.cover_url ? (
          <img
            src={book.cover_url}
            alt={book.title}
            className="w-full h-full object-cover"
            onError={(e) => (e.target.style.display = 'none')}
          />
        ) : (
          <CoverPlaceholder title={book.title} />
        )}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-semibold text-gray-900 text-sm leading-snug group-hover:text-primary-700 transition-colors line-clamp-2">
            {book.title}
          </h3>
          <StatusBadge stock={book.stock} totalStock={book.total_stock} />
        </div>
        <p className="text-xs text-gray-500 mb-2">{book.author}</p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
          {book.book_categories?.name && (
            <span className="px-2 py-0.5 bg-primary-50 text-primary-700 font-medium rounded-full">
              {book.book_categories.name}
            </span>
          )}
          {book.isbn && <span>ISBN: {book.isbn}</span>}
          {book.year && <span>• {book.year}</span>}
          {book.publisher && <span>• {book.publisher}</span>}
        </div>
      </div>

      {/* Stock info */}
      <div className="hidden sm:flex flex-col items-end justify-center shrink-0">
        <p className="text-xs text-gray-400">Tersedia</p>
        <p className="font-bold text-gray-900">{book.stock}<span className="font-normal text-gray-400">/{book.total_stock}</span></p>
      </div>
    </Link>
  )
}

// ─── Pagination ────────────────────────────────────────────
function Pagination({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null

  const pages = []
  const delta = 1
  for (let i = 1; i <= totalPages; i++) {
    if (
      i === 1 ||
      i === totalPages ||
      (i >= currentPage - delta && i <= currentPage + delta)
    ) {
      pages.push(i)
    }
  }

  const withEllipsis = []
  pages.forEach((p, idx) => {
    if (idx > 0 && p - pages[idx - 1] > 1) withEllipsis.push('…')
    withEllipsis.push(p)
  })

  return (
    <div className="flex items-center justify-center gap-1 mt-10">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronLeft size={16} />
      </button>
      {withEllipsis.map((p, i) =>
        p === '…' ? (
          <span key={`e${i}`} className="px-2 py-1 text-gray-400 text-sm">…</span>
        ) : (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`min-w-[36px] h-9 rounded-lg text-sm font-medium transition-colors ${
              p === currentPage
                ? 'bg-primary-600 text-white shadow-sm'
                : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {p}
          </button>
        )
      )}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  )
}

// ─── Filter Sidebar ────────────────────────────────────────
function FilterSidebar({ categories, filters, setFilters, onClose }) {
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 30 }, (_, i) => currentYear - i)

  const clearAll = () =>
    setFilters({ categoryId: '', year: '', availableOnly: false })

  const hasFilters = filters.categoryId || filters.year || filters.availableOnly

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-gray-500" />
          <h3 className="font-semibold text-gray-900 text-sm">Filter</h3>
        </div>
        <div className="flex items-center gap-2">
          {hasFilters && (
            <button
              onClick={clearAll}
              className="text-xs text-red-500 hover:text-red-700 font-medium"
            >
              Reset
            </button>
          )}
          {onClose && (
            <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 md:hidden">
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Ketersediaan */}
      <div>
        <label className="flex items-center gap-3 cursor-pointer group">
          <div
            onClick={() => setFilters((f) => ({ ...f, availableOnly: !f.availableOnly }))}
            className={`w-10 h-6 rounded-full transition-colors relative ${
              filters.availableOnly ? 'bg-primary-600' : 'bg-gray-200'
            }`}
          >
            <span
              className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                filters.availableOnly ? 'translate-x-5' : 'translate-x-1'
              }`}
            />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">Hanya yang Tersedia</p>
            <p className="text-xs text-gray-500">Filter buku dengan stok &gt; 0</p>
          </div>
        </label>
      </div>

      {/* Kategori */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Tag size={13} className="text-gray-400" />
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Kategori</p>
        </div>
        <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
          <button
            onClick={() => setFilters((f) => ({ ...f, categoryId: '' }))}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
              !filters.categoryId
                ? 'bg-primary-50 text-primary-700 font-medium'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            Semua Kategori
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() =>
                setFilters((f) => ({
                  ...f,
                  categoryId: f.categoryId === cat.id ? '' : cat.id,
                }))
              }
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between ${
                filters.categoryId === cat.id
                  ? 'bg-primary-50 text-primary-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              {cat.bookCount > 0 && (
                <span className="text-xs text-gray-400 ml-2 shrink-0">{cat.bookCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tahun */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Calendar size={13} className="text-gray-400" />
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Tahun Terbit</p>
        </div>
        <select
          value={filters.year}
          onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary-400 bg-white"
        >
          <option value="">Semua Tahun</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

// ─── Inner component that uses useSearchParams ──────────────
function CatalogInner() {
  const searchParams = useSearchParams()
  const router = useRouter()

  // State
  const [searchInput, setSearchInput]         = useState(searchParams.get('q') || '')
  const [view, setView]                       = useState('grid')
  const [showMobileFilter, setShowMobileFilter] = useState(false)
  const [books, setBooks]                     = useState([])
  const [categories, setCategoriesState]      = useState([])
  const [totalCount, setTotalCount]           = useState(0)
  const [loading, setLoading]                 = useState(true)
  const [page, setPage]                       = useState(1)
  const [filters, setFilters]                 = useState({
    categoryId:   searchParams.get('category') || '',
    year:         '',
    availableOnly: false,
  })

  const debouncedSearch = useDebounce(searchInput, 350)
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // ── Fetch categories once ─────────────────────────────
  useEffect(() => {
    supabase
      .from('book_categories')
      .select('id, name, books(id)')
      .order('name')
      .then(({ data }) => {
        setCategoriesState(
          (data || []).map((c) => ({ ...c, bookCount: c.books?.length || 0 }))
        )
      })
  }, [])

  // ── Fetch books whenever filters/search/page change ──
  const fetchBooks = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('books')
        .select('id, title, author, publisher, year, isbn, cover_url, stock, total_stock, rack_location, book_categories(id, name)', { count: 'exact' })

      if (debouncedSearch.trim()) {
        query = query.or(
          `title.ilike.%${debouncedSearch}%,author.ilike.%${debouncedSearch}%,isbn.ilike.%${debouncedSearch}%`
        )
      }
      if (filters.categoryId) query = query.eq('category_id', filters.categoryId)
      if (filters.year)       query = query.eq('year', Number(filters.year))
      if (filters.availableOnly) query = query.gt('stock', 0)

      const from = (page - 1) * PAGE_SIZE
      const to   = from + PAGE_SIZE - 1

      const { data, error, count } = await query
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) throw error
      setBooks(data || [])
      setTotalCount(count || 0)
    } catch (err) {
      console.error('Catalog fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, filters, page])

  useEffect(() => {
    fetchBooks()
  }, [fetchBooks])

  // Reset page when search/filter changes
  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, filters])

  const handlePageChange = (p) => {
    setPage(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const hasActiveFilters = filters.categoryId || filters.year || filters.availableOnly

  return (
    <>
      {/* ── Page Header ───────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="font-display font-bold text-gray-900 text-3xl mb-1">Katalog Buku</h1>
          <p className="text-gray-500 text-sm">
            Jelajahi {totalCount > 0 ? totalCount.toLocaleString('id-ID') : '—'} koleksi buku perpustakaan
          </p>

          {/* Search */}
          <div className="relative mt-6 max-w-2xl">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari judul, pengarang, atau ISBN…"
              className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent bg-white placeholder:text-gray-400"
            />
            {searchInput && (
              <button
                onClick={() => setSearchInput('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">

          {/* ── Sidebar Filter (Desktop) ─────────────────── */}
          <aside className="hidden lg:block w-60 shrink-0">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sticky top-24">
              <FilterSidebar
                categories={categories}
                filters={filters}
                setFilters={setFilters}
              />
            </div>
          </aside>

          {/* ── Content ─────────────────────────────────── */}
          <div className="flex-1 min-w-0">

            {/* Toolbar */}
            <div className="flex items-center justify-between mb-6 gap-4">
              <div className="flex items-center gap-3">
                {/* Mobile filter toggle */}
                <button
                  onClick={() => setShowMobileFilter(true)}
                  className={`lg:hidden flex items-center gap-2 px-3 py-2 border rounded-lg text-sm font-medium transition-colors ${
                    hasActiveFilters
                      ? 'border-primary-300 bg-primary-50 text-primary-700'
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <SlidersHorizontal size={15} />
                  Filter
                  {hasActiveFilters && (
                    <span className="w-4 h-4 bg-primary-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      !
                    </span>
                  )}
                </button>

                {/* Active filter tags */}
                <div className="hidden sm:flex items-center gap-2 flex-wrap">
                  {filters.categoryId && (
                    <span className="flex items-center gap-1 px-2.5 py-1 bg-primary-50 text-primary-700 text-xs font-medium rounded-full">
                      {categories.find((c) => c.id === filters.categoryId)?.name}
                      <button
                        onClick={() => setFilters((f) => ({ ...f, categoryId: '' }))}
                        className="hover:text-primary-900"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  {filters.year && (
                    <span className="flex items-center gap-1 px-2.5 py-1 bg-primary-50 text-primary-700 text-xs font-medium rounded-full">
                      {filters.year}
                      <button
                        onClick={() => setFilters((f) => ({ ...f, year: '' }))}
                        className="hover:text-primary-900"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  {filters.availableOnly && (
                    <span className="flex items-center gap-1 px-2.5 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-full">
                      Tersedia
                      <button
                        onClick={() => setFilters((f) => ({ ...f, availableOnly: false }))}
                        className="hover:text-green-900"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  )}
                </div>

                <p className="text-sm text-gray-500">
                  {loading ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <>{totalCount.toLocaleString('id-ID')} buku ditemukan</>
                  )}
                </p>
              </div>

              {/* View toggle */}
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setView('grid')}
                  className={`p-1.5 rounded-md transition-colors ${
                    view === 'grid' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
                  }`}
                  title="Tampilan Grid"
                >
                  <LayoutGrid size={16} />
                </button>
                <button
                  onClick={() => setView('list')}
                  className={`p-1.5 rounded-md transition-colors ${
                    view === 'list' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
                  }`}
                  title="Tampilan List"
                >
                  <List size={16} />
                </button>
              </div>
            </div>

            {/* Books */}
            {loading ? (
              <div className={view === 'grid'
                ? 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4'
                : 'space-y-3'
              }>
                {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                  <div
                    key={i}
                    className={`animate-pulse bg-gray-200 rounded-2xl ${
                      view === 'grid' ? 'h-72' : 'h-28'
                    }`}
                  />
                ))}
              </div>
            ) : books.length === 0 ? (
              <div className="text-center py-20">
                <BookOpen size={48} className="text-gray-300 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-700 text-lg mb-2">Buku tidak ditemukan</h3>
                <p className="text-gray-500 text-sm mb-6">
                  Coba ubah kata kunci atau hapus filter yang aktif.
                </p>
                <button
                  onClick={() => {
                    setSearchInput('')
                    setFilters({ categoryId: '', year: '', availableOnly: false })
                  }}
                  className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Reset Pencarian
                </button>
              </div>
            ) : view === 'grid' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                {books.map((book) => <BookGridCard key={book.id} book={book} />)}
              </div>
            ) : (
              <div className="space-y-3">
                {books.map((book) => <BookListRow key={book.id} book={book} />)}
              </div>
            )}

            {/* Pagination */}
            {!loading && (
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            )}
          </div>
        </div>
      </div>

      {/* ── Mobile Filter Drawer ──────────────────────────── */}
      {showMobileFilter && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowMobileFilter(false)}
          />
          <div className="absolute right-0 top-0 bottom-0 w-80 max-w-full bg-white shadow-xl p-6 overflow-y-auto animate-slide-in">
            <FilterSidebar
              categories={categories}
              filters={filters}
              setFilters={(v) => {
                setFilters(v)
              }}
              onClose={() => setShowMobileFilter(false)}
            />
            <div className="mt-6 pt-4 border-t border-gray-100">
              <button
                onClick={() => setShowMobileFilter(false)}
                className="w-full py-3 bg-primary-600 text-white font-medium rounded-xl hover:bg-primary-700 transition-colors"
              >
                Terapkan Filter
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// ─── Page with Suspense boundary for useSearchParams ───────
export default function CatalogPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center py-32">
        <Loader2 size={32} className="animate-spin text-primary-600" />
      </div>
    }>
      <CatalogInner />
    </Suspense>
  )
}
