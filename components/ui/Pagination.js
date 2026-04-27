'use client'

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { cn, getPaginationRange } from '@/lib/utils'

export default function Pagination({
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
}) {
  const from = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const to = Math.min(currentPage * pageSize, totalCount)
  const pages = getPaginationRange(currentPage, totalPages)

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 py-3 border-t border-gray-200">
      {/* Info */}
      <div className="flex items-center gap-3 text-sm text-gray-500">
        <span>
          Menampilkan <span className="font-medium text-gray-700">{from}–{to}</span>{' '}
          dari <span className="font-medium text-gray-700">{totalCount.toLocaleString('id-ID')}</span> data
        </span>

        {onPageSizeChange && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs">Per halaman:</span>
            <select
              value={pageSize}
              onChange={e => onPageSizeChange(Number(e.target.value))}
              className="text-xs border border-gray-200 rounded-md px-1.5 py-1 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary-400"
            >
              {pageSizeOptions.map(size => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Page buttons */}
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <PageBtn
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
            aria-label="Halaman pertama"
          >
            <ChevronsLeft size={14} />
          </PageBtn>
          <PageBtn
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            aria-label="Halaman sebelumnya"
          >
            <ChevronLeft size={14} />
          </PageBtn>

          {pages.map((page, i) =>
            page === '...' ? (
              <span key={`dots-${i}`} className="px-2 text-gray-400 text-sm select-none">
                ···
              </span>
            ) : (
              <PageBtn
                key={page}
                onClick={() => onPageChange(page)}
                active={page === currentPage}
              >
                {page}
              </PageBtn>
            )
          )}

          <PageBtn
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            aria-label="Halaman berikutnya"
          >
            <ChevronRight size={14} />
          </PageBtn>
          <PageBtn
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
            aria-label="Halaman terakhir"
          >
            <ChevronsRight size={14} />
          </PageBtn>
        </div>
      )}
    </div>
  )
}

function PageBtn({ children, onClick, disabled, active, ...props }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex h-7 min-w-[28px] items-center justify-center rounded-md px-2',
        'text-xs font-medium transition-colors duration-150',
        active
          ? 'bg-primary-600 text-white shadow-sm'
          : 'text-gray-600 hover:bg-gray-100',
        disabled && 'opacity-40 cursor-not-allowed pointer-events-none'
      )}
      {...props}
    >
      {children}
    </button>
  )
}
