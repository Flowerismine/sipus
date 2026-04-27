'use client'

// components/books/BookTable.js
import Link from 'next/link'
import { StockBadge } from '@/components/ui/Badge'
import { truncate } from '@/lib/utils'
import { Edit2, Eye } from 'lucide-react'

/**
 * Tabel buku dengan kolom lengkap
 * @param {{ books: object[], onEdit?: (book) => void }} props
 */
export default function BookTable({ books = [], onEdit }) {
  if (books.length === 0) {
    return (
      <div className="text-center py-12 text-sm text-gray-400">
        Tidak ada buku yang ditemukan.
      </div>
    )
  }

  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr>
            <th>Judul & Penulis</th>
            <th>Kategori</th>
            <th>ISBN</th>
            <th>Tahun</th>
            <th>Rak</th>
            <th>Stok</th>
            <th className="text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {books.map(book => (
            <tr key={book.id}>
              <td>
                <div className="flex items-center gap-3">
                  {/* Mini cover */}
                  <div className="h-10 w-8 rounded bg-gradient-to-br from-primary-100 to-blue-100 flex-shrink-0 overflow-hidden">
                    {book.cover_url
                      ? <img src={book.cover_url} alt="" className="h-full w-full object-cover" />
                      : <div className="h-full w-full flex items-center justify-center text-[8px] text-primary-300 font-bold text-center p-0.5 leading-tight">
                          {book.title.slice(0, 4)}
                        </div>
                    }
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 text-sm">
                      {truncate(book.title, 40)}
                    </p>
                    <p className="text-xs text-gray-400 truncate max-w-[200px]">{book.author}</p>
                  </div>
                </div>
              </td>
              <td>
                <span className="text-xs text-gray-500">
                  {book.book_categories?.name || '—'}
                </span>
              </td>
              <td>
                <span className="font-mono text-xs text-gray-500">{book.isbn || '—'}</span>
              </td>
              <td className="text-sm text-gray-600">{book.year || '—'}</td>
              <td>
                {book.rack_location
                  ? <span className="font-mono text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{book.rack_location}</span>
                  : <span className="text-gray-300">—</span>
                }
              </td>
              <td>
                <StockBadge stock={book.stock} total={book.total_stock} />
              </td>
              <td>
                <div className="flex items-center justify-end gap-1">
                  <Link
                    href={`/dashboard/books/${book.id}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                    title="Lihat detail"
                  >
                    <Eye size={14} />
                  </Link>
                  {onEdit && (
                    <button
                      onClick={() => onEdit(book)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                      title="Edit buku"
                    >
                      <Edit2 size={14} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
