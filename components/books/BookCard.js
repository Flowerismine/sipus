import Image from 'next/image'
import Link from 'next/link'
import { BookOpen, MapPin, Hash } from 'lucide-react'
import { StockBadge, Badge } from '@/components/ui/Badge'
import { truncate } from '@/lib/utils'

export default function BookCard({ book }) {
  const { id, title, author, publisher, year, cover_url, stock, total_stock, rack_location, book_categories } = book

  return (
    <Link href={`/dashboard/books/${id}`}>
      <div className="card group hover:border-primary-200 hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer h-full flex flex-col">
        {/* Cover */}
        <div className="relative h-44 w-full bg-gradient-to-br from-primary-50 to-blue-100 flex-shrink-0 overflow-hidden">
          {cover_url ? (
            <Image
              src={cover_url}
              alt={title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4">
              <BookOpen size={32} className="text-primary-300" />
              <p className="text-xs text-primary-400 text-center font-medium line-clamp-2 leading-tight">
                {title}
              </p>
            </div>
          )}

          {/* Category pill overlay */}
          {book_categories?.name && (
            <div className="absolute top-2 left-2">
              <Badge color="blue" className="text-[10px] px-2 py-0.5 shadow-sm backdrop-blur-sm bg-blue-100/90">
                {book_categories.name}
              </Badge>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col flex-1 p-4 gap-2">
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900 text-sm leading-snug line-clamp-2 group-hover:text-primary-700 transition-colors">
              {title}
            </h3>
            <p className="text-xs text-gray-500 mt-1 truncate">{author}</p>
            {(publisher || year) && (
              <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                {[publisher, year].filter(Boolean).join(', ')}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <StockBadge stock={stock} total={total_stock} />

            {rack_location && (
              <span className="flex items-center gap-1 text-[11px] text-gray-400">
                <MapPin size={11} />
                {rack_location}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
