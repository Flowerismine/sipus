import { TableSkeleton } from '@/components/ui/LoadingSpinner'

export default function ReservationsLoading() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-2">
        <div className="h-7 w-44 bg-gray-200 rounded-lg animate-pulse" />
        <div className="h-4 w-60 bg-gray-100 rounded animate-pulse" />
      </div>
      <div className="flex gap-2">
        {['Menunggu', 'Siap Diambil', 'Selesai', 'Dibatalkan'].map((tab) => (
          <div key={tab} className="h-9 w-28 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <TableSkeleton rows={6} cols={5} />
      </div>
    </div>
  )
}
