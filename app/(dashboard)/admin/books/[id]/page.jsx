// app/(dashboard)/admin/books/[id]/page.jsx
// Halaman Detail Buku — Server Component
// Menampilkan info lengkap + riwayat peminjaman + tombol edit/hapus

import { notFound, redirect } from 'next/navigation'
import Link                   from 'next/link'
import { requireStaff }       from '@/lib/auth'
import { getBookById }        from '@/lib/actions/books'
import { formatDate, formatDateShort } from '@/lib/utils'
import {
  ArrowLeft, BookOpen, MapPin, Hash, Package,
  Calendar, User, Edit, Building2,
} from 'lucide-react'
import { LoanStatusBadge }  from '@/components/ui/Badge'
import BookDetailClient     from '../_components/BookDetailClient'

export async function generateMetadata({ params }) {
  const { book } = await getBookById(params.id)
  return { title: book ? `${book.title} | SIPUS` : 'Buku Tidak Ditemukan | SIPUS' }
}

export const dynamic = 'force-dynamic'

// ── Sub-komponen: Info item ───────────────────────────────────────────────────

function InfoItem({ icon: Icon, label, value }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100">
        <Icon size={13} className="text-slate-500" />
      </div>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{label}</p>
        <p className="text-sm font-medium text-slate-700 mt-0.5">{value}</p>
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function BookDetailPage({ params }) {
  const { role } = await requireStaff()
  const { book, loans, error } = await getBookById(params.id)

  if (error || !book) notFound()

  const isAdmin   = role === 'admin'
  const stockPct  = book.total_stock > 0 ? (book.stock / book.total_stock) * 100 : 0
  const stockColor =
    book.stock === 0 ? 'bg-red-500' :
    book.stock <= 2  ? 'bg-amber-500' : 'bg-emerald-500'

  return (
    <div className="space-y-6">

      {/* ── Breadcrumb ─────────────────────────────────────── */}
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Link href="/admin/books" className="hover:text-slate-600 transition-colors flex items-center gap-1">
          <ArrowLeft size={13} /> Katalog Buku
        </Link>
        <span>/</span>
        <span className="text-slate-600 truncate max-w-xs">{book.title}</span>
      </div>

      {/* ── Card utama ─────────────────────────────────────── */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-6 p-6 sm:flex-row">

          {/* Cover */}
          <div className="flex-shrink-0">
            <div className="h-52 w-36 overflow-hidden rounded-xl bg-gradient-to-br from-blue-100 to-indigo-200 shadow-md">
              {book.cover_url ? (
                <img
                  src={book.cover_url}
                  alt={book.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center">
                  <BookOpen size={32} className="text-blue-300" strokeWidth={1.5} />
                  <p className="text-[10px] text-blue-300 leading-tight font-medium">
                    {book.title.slice(0, 30)}
                  </p>
                </div>
              )}
            </div>

            {/* Stok mini-bar */}
            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Stok</span>
                <span className="font-semibold text-slate-700">{book.stock} / {book.total_stock}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100">
                <div
                  className={cn('h-full rounded-full transition-all', stockColor)}
                  style={{ width: `${stockPct}%` }}
                />
              </div>
              <p className={cn('text-center text-[10px] font-semibold',
                book.stock === 0 ? 'text-red-500' :
                book.stock <= 2  ? 'text-amber-600' : 'text-emerald-600'
              )}>
                {book.stock === 0 ? 'HABIS' : book.stock <= 2 ? 'TERBATAS' : 'TERSEDIA'}
              </p>
            </div>
          </div>

          {/* Info buku */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                {book.book_categories?.name && (
                  <span className="mb-2 inline-block rounded-lg bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                    {book.book_categories?.name}
                  </span>
                )}
                <h1 className="text-xl font-bold text-slate-900 font-display leading-snug">
                  {book.title}
                </h1>
                <p className="mt-1 text-sm text-slate-500">{book.author}</p>
              </div>

              {/* Aksi edit/hapus — delegasi ke client untuk interaktivitas */}
              <BookDetailClient bookId={book.id} bookTitle={book.title} isAdmin={isAdmin} defaultValues={book} />
            </div>

            {/* Info grid */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoItem icon={Building2} label="Penerbit"     value={book.publisher} />
              <InfoItem icon={Calendar}  label="Tahun Terbit" value={book.year} />
              <InfoItem icon={Hash}      label="ISBN"         value={book.isbn} />
              <InfoItem icon={MapPin}    label="Lokasi Rak"   value={book.rack_location} />
              <InfoItem icon={Package}   label="Total Stok"   value={`${book.total_stock} eksemplar`} />
              <InfoItem icon={Calendar}  label="Ditambahkan"  value={formatDate(book.created_at)} />
            </div>

            {/* Deskripsi */}
            {book.description && (
              <div className="mt-5 rounded-xl bg-slate-50 p-4 border border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2">Sinopsis</p>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {book.description}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Riwayat peminjaman ─────────────────────────────── */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800">Riwayat Peminjaman</h2>
            <p className="text-xs text-slate-400">10 transaksi terbaru untuk buku ini</p>
          </div>
          <Link
            href={`/admin/loans?book_id=${book.id}`}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
          >
            Lihat semua →
          </Link>
        </div>

        {loans.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
              <BookOpen size={20} strokeWidth={1.5} className="text-slate-400" />
            </div>
            <p className="mt-3 text-sm text-slate-500">Belum pernah dipinjam</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  {['Anggota', 'Tgl Pinjam', 'Jatuh Tempo', 'Dikembalikan', 'Status'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loans.map(loan => (
                  <tr key={loan.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700">
                          {loan.members?.name?.charAt(0)?.toUpperCase() ?? '?'}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-700">{loan.members?.name ?? '—'}</p>
                          <p className="text-[10px] text-slate-400">{loan.members?.nim ?? ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">{formatDateShort(loan.loan_date)}</td>
                    <td className="px-5 py-3 text-xs text-slate-600">{formatDateShort(loan.due_date)}</td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {loan.return_date ? formatDateShort(loan.return_date) : <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-5 py-3">
                      <LoanStatusBadge status={loan.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// cn helper lokal (agar tidak perlu tambah import)
function cn(...cls) {
  return cls.filter(Boolean).join(' ')
}
