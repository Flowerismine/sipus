import { TableSkeleton } from '@/components/ui/LoadingSpinner'

export default function LoansLoading() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-40 bg-gray-200 rounded-lg animate-pulse" />
          <div className="h-4 w-56 bg-gray-100 rounded animate-pulse" />
        </div>
        <div className="h-10 w-40 bg-gray-200 rounded-lg animate-pulse" />
      </div>
      {/* Tab skeleton */}
      <div className="flex gap-2 border-b border-gray-200 pb-0">
        {['Semua', 'Aktif', 'Terlambat', 'Selesai'].map((tab) => (
          <div key={tab} className="h-9 w-20 bg-gray-100 rounded-t-lg animate-pulse" />
        ))}
      </div>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <TableSkeleton rows={8} cols={6} />
      </div>
    </div>
  )
}
