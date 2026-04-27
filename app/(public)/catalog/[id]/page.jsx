'use client'

// ============================================================
// app/(public)/catalog/[id]/page.jsx
// Halaman Detail Buku Publik
// Info lengkap, status real-time, reservasi (perlu login),
// lokasi rak, buku lain dari pengarang yang sama
// ============================================================

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import {
  BookOpen,
  User,
  Building2,
  Calendar,
  Hash,
  MapPin,
  Package,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  XCircle,
  Clock,
  BookMarked,
  LogIn,
  ChevronRight,
  Loader2,
  Copy,
  CheckCheck,
  Star,
  LayoutGrid,
} from 'lucide-react'
import toast from 'react-hot-toast'

// ─── Helpers ───────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function addDays(dateStr, days) {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

// ─── Availability Badge (large) ─────────────────────────────
function AvailabilityBlock({ book, earliestReturn }) {
  if (book.stock > 0) {
    return (
      <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
        <CheckCircle size={20} className="text-green-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-green-800">Tersedia untuk Dipinjam</p>
          <p className="text-sm text-green-600 mt-0.5">
            {book.stock} dari {book.total_stock} eksemplar siap dipinjam di meja layanan.
          </p>
        </div>
      </div>
    )
  }

  if (book.stock === 0) {
    return (
      <div className="space-y-3">
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
          <XCircle size={20} className="text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-800">Semua Eksemplar Sedang Dipinjam</p>
            {earliestReturn && (
              <p className="text-sm text-red-600 mt-0.5">
                Estimasi kembali: <strong>{earliestReturn}</strong>
              </p>
            )}
          </div>
        </div>
      </div>
    )
  }

  return null
}

// ─── Cover Placeholder ─────────────────────────────────────
function BigCoverPlaceholder({ title }) {
  const colors = [
    'from-blue-500 to-blue-700',
    'from-emerald-500 to-emerald-700',
    'from-violet-500 to-violet-700',
    'from-amber-500 to-amber-700',
    'from-rose-500 to-rose-700',
    'from-cyan-500 to-cyan-700',
  ]
  const color = colors[(title?.charCodeAt(0) || 0) % colors.length]
  return (
    <div className={`w-full h-full bg-gradient-to-br ${color} flex flex-col items-center justify-center rounded-2xl`}>
      <BookOpen size={48} className="text-white/60 mb-3" />
      <span className="text-white/80 font-bold text-3xl">{title?.slice(0, 2).toUpperCase() || 'BK'}</span>
    </div>
  )
}

// ─── Mini book card for "same author" ─────────────────────
function SameAuthorCard({ book }) {
  const isAvailable = book.stock > 0
  return (
    <Link
      href={`/catalog/${book.id}`}
      className="group flex gap-3 p-3 bg-white rounded-xl border border-gray-100 hover:border-primary-200 hover:shadow-md transition-all"
    >
      <div className="w-12 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0">
        {book.cover_url ? (
          <img
            src={book.cover_url}
            alt={book.title}
            className="w-full h-full object-cover"
            onError={(e) => (e.target.style.display = 'none')}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-200 to-gray-300">
            <BookOpen size={18} className="text-gray-400" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 line-clamp-2 group-hover:text-primary-700 transition-colors leading-snug">
          {book.title}
        </p>
        <p className="text-xs text-gray-500 mt-1">{book.year || '-'}</p>
        <span className={`mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium ${
          isAvailable ? 'text-green-600' : 'text-red-500'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${isAvailable ? 'bg-green-500' : 'bg-red-400'}`} />
          {isAvailable ? 'Tersedia' : 'Habis'}
        </span>
      </div>
    </Link>
  )
}

// ─── Info Row ───────────────────────────────────────────────
function InfoRow({ icon, label, value }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
      <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-0.5">{label}</p>
        <p className="text-sm text-gray-900 font-medium break-words">{value}</p>
      </div>
    </div>
  )
}

// ─── Main Page ─────────────────────────────────────────────
export default function BookDetailPage() {
  const { id } = useParams()
  const router  = useRouter()

  const [book, setBook]                   = useState(null)
  const [sameAuthorBooks, setSameAuthorBooks] = useState([])
  const [earliestReturn, setEarliestReturn] = useState(null)
  const [loading, setLoading]             = useState(true)
  const [user, setUser]                   = useState(null)
  const [reserving, setReserving]         = useState(false)
  const [existingReservation, setExistingReservation] = useState(null)
  const [copiedISBN, setCopiedISBN]       = useState(false)

  // ── Auth check ──────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  // ── Fetch book data ─────────────────────────────────────
  useEffect(() => {
    if (!id) return
    const fetchBook = async () => {
      setLoading(true)
      try {
        // 1. Buku detail
        const { data: bookData, error: bookErr } = await supabase
          .from('books')
          .select('*, book_categories(id, name)')
          .eq('id', id)
          .single()

        if (bookErr) throw bookErr
        setBook(bookData)

        // 2. Estimasi kembali (pinjaman aktif paling awal berakhir)
        if (bookData.stock === 0) {
          const { data: loans } = await supabase
            .from('loans')
            .select('due_date')
            .eq('book_id', id)
            .in('status', ['active', 'overdue'])
            .order('due_date', { ascending: true })
            .limit(1)

          if (loans?.[0]?.due_date) {
            setEarliestReturn(formatDate(loans[0].due_date))
          }
        }

        // 3. Buku lain dari pengarang yang sama
        const { data: sameAuthor } = await supabase
          .from('books')
          .select('id, title, year, cover_url, stock')
          .eq('author', bookData.author)
          .neq('id', id)
          .limit(4)

        setSameAuthorBooks(sameAuthor || [])

        // 4. Cek reservasi user yang sudah ada (jika login)
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          const { data: members } = await supabase
            .from('members')
            .select('id')
            .eq('user_id', session.user.id)
            .single()

          if (members) {
            const { data: existing } = await supabase
              .from('reservations')
              .select('id, status')
              .eq('book_id', id)
              .eq('member_id', members.id)
              .in('status', ['pending', 'ready'])
              .maybeSingle()
            setExistingReservation(existing)
          }
        }
      } catch (err) {
        console.error('Book detail error:', err)
        toast.error('Gagal memuat data buku')
      } finally {
        setLoading(false)
      }
    }
    fetchBook()
  }, [id])

  // ── Handle Reservasi ────────────────────────────────────
  const handleReservasi = async () => {
    if (!user) {
      router.push(`/login?redirect=/catalog/${id}`)
      return
    }

    if (existingReservation) {
      toast('Kamu sudah memiliki reservasi aktif untuk buku ini.', { icon: 'ℹ️' })
      return
    }

    setReserving(true)
    try {
      // Get member id
      const { data: member, error: memberErr } = await supabase
        .from('members')
        .select('id, status')
        .eq('user_id', user.id)
        .single()

      if (memberErr || !member) {
        toast.error('Data anggota tidak ditemukan. Hubungi petugas perpustakaan.')
        return
      }

      if (member.status !== 'active') {
        toast.error('Status keanggotaan Anda tidak aktif. Hubungi petugas.')
        return
      }

      // Buat reservasi
      const expireDate = new Date()
      expireDate.setDate(expireDate.getDate() + 3)

      const { error: resErr } = await supabase.from('reservations').insert([{
        book_id:    id,
        member_id:  member.id,
        status:     'pending',
        notes:      'Reservasi dari OPAC publik',
        expires_at: expireDate.toISOString(),
      }])

      if (resErr) throw resErr
      toast.success('Reservasi berhasil! Cek halaman Reservasi Saya untuk status antrian.')
      setExistingReservation({ status: 'pending' })
    } catch (err) {
      console.error('Reservation error:', err)
      toast.error('Gagal membuat reservasi. Coba lagi.')
    } finally {
      setReserving(false)
    }
  }

  const handleCopyISBN = () => {
    if (!book?.isbn) return
    navigator.clipboard.writeText(book.isbn)
    setCopiedISBN(true)
    setTimeout(() => setCopiedISBN(false), 2000)
  }

  // ── Loading ─────────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="animate-pulse">
          <div className="h-4 w-32 bg-gray-200 rounded mb-8" />
          <div className="flex gap-8 flex-col lg:flex-row">
            <div className="w-full lg:w-72 h-96 bg-gray-200 rounded-2xl shrink-0" />
            <div className="flex-1 space-y-4">
              <div className="h-8 bg-gray-200 rounded w-3/4" />
              <div className="h-5 bg-gray-200 rounded w-1/2" />
              <div className="h-4 bg-gray-100 rounded w-1/4" />
              <div className="h-24 bg-gray-100 rounded mt-6" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Not Found ────────────────────────────────────────────
  if (!book) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <BookOpen size={48} className="text-gray-300 mx-auto mb-4" />
        <h2 className="font-display font-bold text-gray-900 text-2xl mb-2">Buku tidak ditemukan</h2>
        <p className="text-gray-500 mb-6">Data buku yang Anda cari tidak tersedia atau sudah dihapus.</p>
        <Link href="/catalog" className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 font-medium transition-colors">
          <ArrowLeft size={16} /> Kembali ke Katalog
        </Link>
      </div>
    )
  }

  const isAvailable = book.stock > 0

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

      {/* ── Breadcrumb ─────────────────────────────────────── */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-500 mb-8">
        <Link href="/" className="hover:text-gray-900 transition-colors">Beranda</Link>
        <ChevronRight size={13} className="text-gray-300" />
        <Link href="/catalog" className="hover:text-gray-900 transition-colors">Katalog</Link>
        <ChevronRight size={13} className="text-gray-300" />
        <span className="text-gray-900 font-medium truncate max-w-xs">{book.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

        {/* ── LEFT: Cover + Quick Info ─────────────────────── */}
        <div className="lg:col-span-1 space-y-6">

          {/* Cover */}
          <div className="relative aspect-[3/4] w-full max-w-xs mx-auto lg:max-w-none rounded-2xl overflow-hidden shadow-xl bg-gray-100">
            {book.cover_url ? (
              <>
                <img
                  src={book.cover_url}
                  alt={book.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none'
                    document.getElementById('cover-placeholder').style.display = 'flex'
                  }}
                />
                <div id="cover-placeholder" className="w-full h-full absolute inset-0" style={{ display: 'none' }}>
                  <BigCoverPlaceholder title={book.title} />
                </div>
              </>
            ) : (
              <BigCoverPlaceholder title={book.title} />
            )}
          </div>

          {/* Stock display */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold text-gray-900 text-sm mb-4 flex items-center gap-2">
              <Package size={15} className="text-gray-400" />
              Status Koleksi
            </h3>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-600">Tersedia</span>
              <span className="font-bold text-gray-900 text-lg">{book.stock} <span className="font-normal text-gray-400 text-sm">eks.</span></span>
            </div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm text-gray-600">Total Koleksi</span>
              <span className="font-bold text-gray-900 text-lg">{book.total_stock} <span className="font-normal text-gray-400 text-sm">eks.</span></span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  isAvailable ? 'bg-green-500' : 'bg-red-400'
                }`}
                style={{ width: `${(book.stock / book.total_stock) * 100}%` }}
              />
            </div>
            <p className="text-xs text-gray-400 mt-2 text-center">
              {book.total_stock - book.stock} sedang dipinjam
            </p>
          </div>

          {/* Rack location */}
          {book.rack_location && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
              <MapPin size={18} className="text-amber-600 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider">Lokasi Rak</p>
                <p className="font-bold text-amber-900 text-lg">{book.rack_location}</p>
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT: Book Info + Actions ───────────────────── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Title & Meta */}
          <div>
            {book.book_categories?.name && (
              <Link
                href={`/catalog?category=${book.book_categories.id}`}
                className="inline-block mb-3 px-3 py-1 bg-primary-100 text-primary-700 text-xs font-semibold rounded-full hover:bg-primary-200 transition-colors"
              >
                {book.book_categories.name}
              </Link>
            )}
            <h1 className="font-display font-bold text-gray-900 text-2xl sm:text-3xl leading-tight mb-2">
              {book.title}
            </h1>
            <Link
              href={`/catalog?q=${encodeURIComponent(book.author)}`}
              className="text-primary-600 hover:text-primary-800 font-medium transition-colors text-lg"
            >
              {book.author}
            </Link>
          </div>

          {/* Availability status */}
          <AvailabilityBlock book={book} earliestReturn={earliestReturn} />

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            {isAvailable ? (
              <div className="flex items-center gap-2 px-5 py-3 bg-green-50 border border-green-200 rounded-xl text-green-800 text-sm font-medium">
                <CheckCircle size={16} className="text-green-600" />
                Kunjungi perpustakaan untuk meminjam
              </div>
            ) : (
              <>
                {existingReservation ? (
                  <div className="flex items-center gap-2 px-5 py-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-sm font-medium">
                    <CheckCircle size={16} className="text-blue-600" />
                    {existingReservation.status === 'ready'
                      ? 'Buku Siap Diambil — Hubungi petugas!'
                      : 'Reservasi Aktif — Menunggu giliran'}
                  </div>
                ) : user ? (
                  <button
                    onClick={handleReservasi}
                    disabled={reserving}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 disabled:opacity-60 transition-colors shadow-sm"
                  >
                    {reserving ? (
                      <><Loader2 size={16} className="animate-spin" />Memproses…</>
                    ) : (
                      <><BookMarked size={16} />Reservasi Buku</>
                    )}
                  </button>
                ) : (
                  <Link
                    href={`/login?redirect=/catalog/${id}`}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition-colors shadow-sm"
                  >
                    <LogIn size={16} />
                    Login untuk Reservasi
                  </Link>
                )}
              </>
            )}

            <Link
              href="/catalog"
              className="flex items-center justify-center gap-2 px-5 py-3 border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors text-sm"
            >
              <LayoutGrid size={15} />
              Kembali ke Katalog
            </Link>
          </div>

          {/* Book description */}
          {book.description && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2 text-sm">
                <Star size={14} className="text-amber-400 fill-amber-400" />
                Deskripsi Buku
              </h2>
              <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">{book.description}</p>
            </div>
          )}

          {/* Book details table */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-semibold text-gray-900 mb-4 text-sm">Informasi Detail</h2>
            <div className="divide-y divide-gray-50">
              <InfoRow
                icon={<User size={14} className="text-gray-400" />}
                label="Pengarang"
                value={book.author}
              />
              <InfoRow
                icon={<Building2 size={14} className="text-gray-400" />}
                label="Penerbit"
                value={book.publisher}
              />
              <InfoRow
                icon={<Calendar size={14} className="text-gray-400" />}
                label="Tahun Terbit"
                value={book.year?.toString()}
              />
              <div className="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
                <div className="w-8 h-8 bg-gray-50 rounded-lg flex items-center justify-center shrink-0">
                  <Hash size={14} className="text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-0.5">ISBN</p>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-gray-900 font-medium">{book.isbn || '-'}</p>
                    {book.isbn && (
                      <button
                        onClick={handleCopyISBN}
                        className="text-gray-400 hover:text-gray-700 transition-colors"
                        title="Salin ISBN"
                      >
                        {copiedISBN ? (
                          <CheckCheck size={14} className="text-green-500" />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
              {book.book_categories?.name && (
                <InfoRow
                  icon={<BookOpen size={14} className="text-gray-400" />}
                  label="Kategori"
                  value={book.book_categories.name}
                />
              )}
              {book.rack_location && (
                <InfoRow
                  icon={<MapPin size={14} className="text-gray-400" />}
                  label="Lokasi Rak"
                  value={book.rack_location}
                />
              )}
            </div>
          </div>

          {/* Reservation info box */}
          {!isAvailable && !existingReservation && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-700">
              <p className="font-semibold mb-1 flex items-center gap-2">
                <Clock size={14} />
                Cara Reservasi
              </p>
              <ul className="space-y-1 text-blue-600 ml-5 list-disc">
                <li>Login atau daftar sebagai anggota perpustakaan</li>
                <li>Klik tombol "Reservasi Buku"</li>
                <li>Petugas akan menginformasikan ketika buku tersedia</li>
                <li>Ambil buku dalam 3 hari setelah notifikasi</li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* ── BUKU LAIN DARI PENGARANG YANG SAMA ─────────────── */}
      {sameAuthorBooks.length > 0 && (
        <section className="mt-14">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-xs font-semibold text-primary-600 uppercase tracking-wider mb-1">Pengarang Sama</p>
              <h2 className="font-display font-bold text-gray-900 text-xl">
                Buku Lain oleh <span className="text-primary-700">{book.author}</span>
              </h2>
            </div>
            <Link
              href={`/catalog?q=${encodeURIComponent(book.author)}`}
              className="hidden sm:flex items-center gap-1 text-sm text-primary-600 hover:text-primary-800 font-medium transition-colors"
            >
              Lihat semua <ChevronRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {sameAuthorBooks.map((b) => (
              <SameAuthorCard key={b.id} book={b} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
