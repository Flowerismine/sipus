'use client'

// ============================================================
// app/(public)/page.jsx
// Halaman Beranda OPAC Publik
// Menampilkan: Hero + Search, Statistik, Buku Terbaru, Kategori
// ============================================================

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import {
  Search,
  BookOpen,
  Users,
  Library,
  ArrowRight,
  BookMarked,
  Tag,
  Sparkles,
  TrendingUp,
  Clock,
  ChevronRight,
} from 'lucide-react'

// ─── Skeleton loaders ──────────────────────────────────────
function BookCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden animate-pulse">
      <div className="bg-gray-200 h-48 w-full" />
      <div className="p-4 space-y-2">
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-1/2" />
        <div className="h-5 bg-gray-100 rounded-full w-1/3 mt-3" />
      </div>
    </div>
  )
}

// ─── Book Cover Placeholder ────────────────────────────────
function BookCoverPlaceholder({ title, author }) {
  const colors = [
    'from-blue-400 to-blue-600',
    'from-emerald-400 to-emerald-600',
    'from-violet-400 to-violet-600',
    'from-amber-400 to-amber-600',
    'from-rose-400 to-rose-600',
    'from-cyan-400 to-cyan-600',
  ]
  const colorIndex = (title?.charCodeAt(0) || 0) % colors.length
  const initials = title?.slice(0, 2).toUpperCase() || 'BK'

  return (
    <div className={`w-full h-full bg-gradient-to-br ${colors[colorIndex]} flex flex-col items-center justify-center p-4`}>
      <BookOpen size={32} className="text-white/70 mb-2" />
      <span className="text-white font-bold text-2xl">{initials}</span>
    </div>
  )
}

// ─── Book Card (Latest) ────────────────────────────────────
function LatestBookCard({ book }) {
  const isAvailable = book.stock > 0

  return (
    <Link
      href={`/catalog/${book.id}`}
      className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md hover:border-primary-200 transition-all duration-200"
    >
      {/* Cover */}
      <div className="relative h-48 overflow-hidden bg-gray-100">
        {book.cover_url ? (
          <img
            src={book.cover_url}
            alt={book.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex' }}
          />
        ) : null}
        <div style={{ display: book.cover_url ? 'none' : 'flex' }} className="w-full h-full">
          <BookCoverPlaceholder title={book.title} author={book.author} />
        </div>

        {/* Status badge */}
        <div className="absolute top-2 right-2">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold backdrop-blur-sm ${
            isAvailable
              ? 'bg-green-500/90 text-white'
              : 'bg-red-500/90 text-white'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isAvailable ? 'bg-green-200' : 'bg-red-200'}`} />
            {isAvailable ? 'Tersedia' : 'Dipinjam'}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 text-sm leading-snug line-clamp-2 group-hover:text-primary-700 transition-colors">
          {book.title}
        </h3>
        <p className="text-xs text-gray-500 mt-1 truncate">{book.author}</p>
        {book.book_categories?.name && (
          <span className="inline-block mt-2 px-2 py-0.5 bg-primary-50 text-primary-700 text-[11px] font-medium rounded-full">
            {book.book_categories.name}
          </span>
        )}
      </div>
    </Link>
  )
}

// ─── Category Card ─────────────────────────────────────────
function CategoryCard({ category, index }) {
  const bgColors = [
    'bg-blue-50 hover:bg-blue-100 border-blue-100 text-blue-700',
    'bg-emerald-50 hover:bg-emerald-100 border-emerald-100 text-emerald-700',
    'bg-violet-50 hover:bg-violet-100 border-violet-100 text-violet-700',
    'bg-amber-50 hover:bg-amber-100 border-amber-100 text-amber-700',
    'bg-rose-50 hover:bg-rose-100 border-rose-100 text-rose-700',
    'bg-cyan-50 hover:bg-cyan-100 border-cyan-100 text-cyan-700',
    'bg-orange-50 hover:bg-orange-100 border-orange-100 text-orange-700',
    'bg-teal-50 hover:bg-teal-100 border-teal-100 text-teal-700',
  ]
  const color = bgColors[index % bgColors.length]

  return (
    <Link
      href={`/catalog?category=${encodeURIComponent(category.id)}`}
      className={`group flex items-center justify-between p-4 rounded-xl border transition-all duration-200 ${color}`}
    >
      <div className="flex items-center gap-3">
        <Tag size={16} className="opacity-70" />
        <span className="font-medium text-sm">{category.name}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs opacity-60 font-medium">{category.bookCount} buku</span>
        <ChevronRight size={14} className="opacity-0 group-hover:opacity-60 group-hover:translate-x-0.5 transition-all" />
      </div>
    </Link>
  )
}

// ─── Main Page ─────────────────────────────────────────────
export default function OPACHomePage() {
  const router = useRouter()
  const [query, setQuery]           = useState('')
  const [stats, setStats]           = useState(null)
  const [latestBooks, setLatestBooks] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      try {
        const [booksRes, membersRes, latestRes, catRes] = await Promise.all([
          // Semua buku (untuk hitung available)
          supabase.from('books').select('id, stock', { count: 'exact' }),
          // Anggota aktif
          supabase.from('members').select('id', { count: 'exact' }).eq('status', 'active'),
          // 8 buku terbaru
          supabase
            .from('books')
            .select('id, title, author, cover_url, stock, total_stock, book_categories(id, name)')
            .order('created_at', { ascending: false })
            .limit(8),
          // Semua kategori beserta jumlah buku
          supabase
            .from('book_categories')
            .select('id, name, books(id)')
            .order('name'),
        ])

        const allBooks = booksRes.data || []
        const availableCount = allBooks.filter((b) => b.stock > 0).length

        setStats({
          totalTitles:   booksRes.count  || 0,
          availableBooks: availableCount,
          activeMembers: membersRes.count || 0,
        })

        setLatestBooks(latestRes.data || [])

        const sorted = (catRes.data || [])
          .map((c) => ({ ...c, bookCount: c.books?.length || 0 }))
          .filter((c) => c.bookCount > 0)
          .sort((a, b) => b.bookCount - a.bookCount)
          .slice(0, 8)
        setCategories(sorted)
      } catch (err) {
        console.error('OPAC home fetch error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    const path = query.trim()
      ? `/catalog?q=${encodeURIComponent(query.trim())}`
      : '/catalog'
    router.push(path)
  }

  return (
    <>
      {/* ── HERO SECTION ────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-700 via-primary-600 to-primary-800">
        {/* Decorative circles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/5 rounded-full" />
          <div className="absolute top-1/2 -left-16 w-64 h-64 bg-white/5 rounded-full" />
          <div className="absolute -bottom-16 right-1/3 w-48 h-48 bg-accent-400/20 rounded-full" />
        </div>

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm text-white/90 text-xs font-medium px-4 py-1.5 rounded-full mb-6 border border-white/20">
            <Sparkles size={12} />
            Katalog Online Perpustakaan Digital
          </div>

          {/* Heading */}
          <h1 className="font-display font-bold text-white text-4xl sm:text-5xl md:text-6xl leading-tight mb-4">
            Temukan Buku
            <span className="text-accent-300"> Impianmu </span>
            di Sini
          </h1>
          <p className="text-primary-100 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Jelajahi ribuan koleksi buku perpustakaan, cek ketersediaan, dan reservasi dengan mudah dari mana saja.
          </p>

          {/* Search bar */}
          <form onSubmit={handleSearch} className="flex gap-2 max-w-2xl mx-auto">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari judul, pengarang, atau ISBN…"
                className="w-full pl-11 pr-4 py-4 rounded-xl text-gray-900 bg-white shadow-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent-400 placeholder:text-gray-400"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-4 bg-accent-500 hover:bg-accent-600 text-white font-semibold rounded-xl shadow-lg transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <Search size={16} />
              <span className="hidden sm:inline">Cari Buku</span>
            </button>
          </form>

          {/* Quick links */}
          <div className="flex flex-wrap gap-2 justify-center mt-6">
            {['Fiksi', 'Sains & Teknologi', 'Sejarah', 'Pendidikan'].map((q) => (
              <button
                key={q}
                onClick={() => router.push(`/catalog?q=${encodeURIComponent(q)}`)}
                className="text-xs text-white/70 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition-colors border border-white/10"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── STATISTIK ────────────────────────────────────────── */}
      <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              icon: <BookOpen size={22} className="text-primary-600" />,
              label: 'Buku Tersedia',
              value: stats?.availableBooks ?? '—',
              bg: 'bg-primary-50',
            },
            {
              icon: <Library size={22} className="text-emerald-600" />,
              label: 'Total Judul',
              value: stats?.totalTitles ?? '—',
              bg: 'bg-emerald-50',
            },
            {
              icon: <Users size={22} className="text-accent-600" />,
              label: 'Anggota Aktif',
              value: stats?.activeMembers ?? '—',
              bg: 'bg-accent-50',
            },
          ].map((s, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl shadow-md border border-gray-100 px-6 py-5 flex items-center gap-4"
            >
              <div className={`w-12 h-12 ${s.bg} rounded-xl flex items-center justify-center shrink-0`}>
                {s.icon}
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 font-display">
                  {loading ? (
                    <span className="inline-block w-12 h-7 bg-gray-200 rounded animate-pulse" />
                  ) : (
                    s.value.toLocaleString('id-ID')
                  )}
                </p>
                <p className="text-sm text-gray-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── BUKU TERBARU ─────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Clock size={16} className="text-primary-500" />
              <span className="text-xs font-semibold text-primary-600 uppercase tracking-wider">Terbaru</span>
            </div>
            <h2 className="font-display font-bold text-gray-900 text-2xl">Buku Baru Ditambahkan</h2>
          </div>
          <Link
            href="/catalog"
            className="hidden sm:flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
          >
            Lihat semua <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => <BookCardSkeleton key={i} />)
            : latestBooks.map((book) => <LatestBookCard key={book.id} book={book} />)}
        </div>

        <div className="text-center mt-8 sm:hidden">
          <Link
            href="/catalog"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white font-medium rounded-xl hover:bg-primary-700 transition-colors"
          >
            Lihat Semua Buku <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* ── KATEGORI POPULER ─────────────────────────────────── */}
      {!loading && categories.length > 0 && (
        <section className="bg-white border-y border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="flex items-center justify-between mb-8">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp size={16} className="text-accent-500" />
                  <span className="text-xs font-semibold text-accent-600 uppercase tracking-wider">Populer</span>
                </div>
                <h2 className="font-display font-bold text-gray-900 text-2xl">Kategori Koleksi</h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {categories.map((cat, idx) => (
                <CategoryCard key={cat.id} category={cat} index={idx} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── CTA SECTION ──────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-3xl p-10 md:p-14 text-center relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none opacity-10">
            <div className="absolute top-0 left-0 w-64 h-64 bg-white rounded-full -translate-x-1/2 -translate-y-1/2" />
            <div className="absolute bottom-0 right-0 w-64 h-64 bg-white rounded-full translate-x-1/2 translate-y-1/2" />
          </div>

          <div className="relative">
            <BookMarked size={40} className="text-white/60 mx-auto mb-4" />
            <h2 className="font-display font-bold text-white text-3xl md:text-4xl mb-4">
              Belum jadi anggota?
            </h2>
            <p className="text-primary-100 text-lg mb-8 max-w-lg mx-auto">
              Daftar sekarang dan nikmati kemudahan meminjam buku, reservasi online, dan pantau peminjaman Anda.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href="/register"
                className="px-8 py-3.5 bg-white text-primary-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors shadow-md"
              >
                Daftar Sekarang
              </Link>
              <Link
                href="/catalog"
                className="px-8 py-3.5 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition-colors border border-white/20"
              >
                Jelajahi Katalog
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
