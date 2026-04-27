'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Search, BookOpen, User, AlertCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { formatDate, calculateDueDate } from '@/lib/utils'
import { FINE_SETTINGS } from '@/lib/constants'

// ── Loan Form ────────────────────────────────────────────────

const loanSchema = z.object({
  book_id:   z.string().uuid('Pilih buku'),
  member_id: z.string().uuid('Pilih anggota'),
  notes:     z.string().max(500).optional(),
})

export function LoanForm({ onSubmit, loading }) {
  const [bookSearch,   setBookSearch]   = useState('')
  const [memberSearch, setMemberSearch] = useState('')
  const [books,        setBooks]        = useState([])
  const [members,      setMembers]      = useState([])
  const [selectedBook,   setSelectedBook]   = useState(null)
  const [selectedMember, setSelectedMember] = useState(null)
  const [searching, setSearching] = useState({ book: false, member: false })

  const { register, handleSubmit, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(loanSchema),
  })

  const dueDate = calculateDueDate(new Date(), FINE_SETTINGS.MAX_LOAN_DAYS)

  // Search books
  const searchBooks = async (q) => {
    if (!q.trim()) return setBooks([])
    setSearching(s => ({ ...s, book: true }))
    const { data } = await supabase
      .from('books').select('id, title, author, stock, cover_url')
      .or(`title.ilike.%${q}%,author.ilike.%${q}%,isbn.ilike.%${q}%`)
      .gt('stock', 0).limit(6)
    setBooks(data || [])
    setSearching(s => ({ ...s, book: false }))
  }

  // Search members
  const searchMembers = async (q) => {
    if (!q.trim()) return setMembers([])
    setSearching(s => ({ ...s, member: true }))
    const { data } = await supabase
      .from('members').select('id, name, nim, email, status')
      .or(`name.ilike.%${q}%,nim.ilike.%${q}%,email.ilike.%${q}%`)
      .eq('status', 'active').limit(6)
    setMembers(data || [])
    setSearching(s => ({ ...s, member: false }))
  }

  const selectBook = (book) => {
    setSelectedBook(book)
    setValue('book_id', book.id)
    setBooks([])
    setBookSearch(book.title)
  }

  const selectMember = (member) => {
    setSelectedMember(member)
    setValue('member_id', member.id)
    setMembers([])
    setMemberSearch(`${member.name} (${member.nim || member.email})`)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Book Search */}
      <div>
        <label className="label">Cari Buku <span className="text-red-500">*</span></label>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={bookSearch}
            onChange={e => { setBookSearch(e.target.value); searchBooks(e.target.value) }}
            className={`input pl-9 ${errors.book_id ? 'input-error' : ''}`}
            placeholder="Cari berdasarkan judul, penulis, atau ISBN..."
          />
          {searching.book && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
              mencari...
            </span>
          )}
        </div>
        {errors.book_id && <p className="error-text">{errors.book_id.message}</p>}

        {/* Book dropdown */}
        {books.length > 0 && (
          <div className="mt-1 border border-gray-200 rounded-lg shadow-lg bg-white overflow-hidden z-10">
            {books.map(book => (
              <button
                key={book.id} type="button"
                onClick={() => selectBook(book)}
                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left transition-colors"
              >
                <BookOpen size={15} className="text-gray-400 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{book.title}</p>
                  <p className="text-xs text-gray-400">{book.author} · {book.stock} tersedia</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Selected book info */}
        {selectedBook && (
          <div className="mt-2 flex items-center gap-2 p-2.5 bg-blue-50 rounded-lg border border-blue-100">
            <BookOpen size={15} className="text-blue-500 flex-shrink-0" />
            <div className="min-w-0 text-xs">
              <span className="font-medium text-blue-800 truncate block">{selectedBook.title}</span>
              <span className="text-blue-600">{selectedBook.stock} eksemplar tersedia</span>
            </div>
          </div>
        )}
      </div>

      {/* Member Search */}
      <div>
        <label className="label">Cari Anggota <span className="text-red-500">*</span></label>
        <div className="relative">
          <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={memberSearch}
            onChange={e => { setMemberSearch(e.target.value); searchMembers(e.target.value) }}
            className={`input pl-9 ${errors.member_id ? 'input-error' : ''}`}
            placeholder="Cari berdasarkan nama, NIM, atau email..."
          />
        </div>
        {errors.member_id && <p className="error-text">{errors.member_id.message}</p>}

        {members.length > 0 && (
          <div className="mt-1 border border-gray-200 rounded-lg shadow-lg bg-white overflow-hidden">
            {members.map(m => (
              <button
                key={m.id} type="button"
                onClick={() => selectMember(m)}
                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 text-left transition-colors"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700 flex-shrink-0">
                  {m.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{m.name}</p>
                  <p className="text-xs text-gray-400">{m.nim} · {m.email}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Due date info */}
      <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 rounded-lg border border-amber-100">
        <AlertCircle size={15} className="text-amber-500 mt-0.5 flex-shrink-0" />
        <div className="text-xs text-amber-800">
          <p className="font-semibold mb-0.5">Batas Pengembalian</p>
          <p>
            {formatDate(dueDate)} ({FINE_SETTINGS.MAX_LOAN_DAYS} hari dari hari ini).{' '}
            Keterlambatan dikenakan denda Rp {FINE_SETTINGS.PER_DAY.toLocaleString('id-ID')}/hari.
          </p>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="label" htmlFor="notes">Catatan (opsional)</label>
        <textarea id="notes" rows={2} className="input resize-none"
          placeholder="Catatan tambahan untuk peminjaman ini..."
          {...register('notes')} />
      </div>

      <div className="flex justify-end gap-3 pt-1">
        <button type="submit" className="btn-primary btn-lg" disabled={loading}>
          {loading ? 'Memproses...' : 'Proses Peminjaman'}
        </button>
      </div>
    </form>
  )
}

// ── Return Form ──────────────────────────────────────────────

export function ReturnForm({ loan, onSubmit, loading }) {
  if (!loan) return null

  const overdueDays = Math.max(0,
    Math.floor((new Date() - new Date(loan.due_date)) / (1000 * 60 * 60 * 24))
  )
  const fineAmount = overdueDays * FINE_SETTINGS.PER_DAY

  return (
    <div className="space-y-5">
      {/* Loan summary */}
      <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Buku</span>
          <span className="font-medium text-gray-800 text-right max-w-[60%]">
            {loan.books?.title}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Peminjam</span>
          <span className="font-medium text-gray-800">{loan.members?.name}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Dipinjam</span>
          <span className="text-gray-700">{formatDate(loan.loan_date)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Batas Kembali</span>
          <span className={`font-medium ${overdueDays > 0 ? 'text-red-600' : 'text-gray-700'}`}>
            {formatDate(loan.due_date)}
            {overdueDays > 0 && ` (${overdueDays} hari terlambat)`}
          </span>
        </div>
      </div>

      {/* Fine warning */}
      {fineAmount > 0 && (
        <div className="flex items-start gap-2.5 p-3.5 bg-red-50 rounded-lg border border-red-200">
          <AlertCircle size={15} className="text-red-500 mt-0.5 flex-shrink-0" />
          <div className="text-sm">
            <p className="font-semibold text-red-700">Denda Keterlambatan</p>
            <p className="text-red-600 mt-0.5">
              {overdueDays} hari × Rp {FINE_SETTINGS.PER_DAY.toLocaleString('id-ID')} = {' '}
              <span className="font-bold">Rp {fineAmount.toLocaleString('id-ID')}</span>
            </p>
          </div>
        </div>
      )}

      {fineAmount === 0 && (
        <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200 text-sm text-green-700">
          ✓ Pengembalian tepat waktu, tidak ada denda.
        </div>
      )}

      <div className="flex justify-end gap-3">
        <button
          className="btn-primary btn-lg"
          onClick={() => onSubmit(loan.id)}
          disabled={loading}
        >
          {loading ? 'Memproses...' : 'Konfirmasi Pengembalian'}
        </button>
      </div>
    </div>
  )
}
