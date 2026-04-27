import { TableSkeleton } from '@/components/ui/LoadingSpinner'

export default function BooksLoading() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-40 bg-gray-200 rounded-lg animate-pulse" />
          <div className="h-4 w-56 bg-gray-100 rounded animate-pulse" />
        </div>
        <div className="h-10 w-32 bg-gray-200 rounded-lg animate-pulse" />
      </div>
      {/* Filter skeleton */}
      <div className="flex gap-3">
        <div className="h-10 w-64 bg-gray-100 rounded-lg animate-pulse" />
        <div className="h-10 w-36 bg-gray-100 rounded-lg animate-pulse" />
      </div>
      {/* Table skeleton */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <TableSkeleton rows={8} cols={6} />
      </div>
    </div>
  )
}
