import { TableSkeleton, CardSkeleton } from '@/components/ui/LoadingSpinner'

export default function FinesLoading() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-2">
        <div className="h-7 w-36 bg-gray-200 rounded-lg animate-pulse" />
        <div className="h-4 w-52 bg-gray-100 rounded animate-pulse" />
      </div>
      <CardSkeleton count={3} />
      <div className="flex gap-2">
        {['Belum Lunas', 'Sudah Lunas', 'Semua'].map((tab) => (
          <div key={tab} className="h-9 w-24 bg-gray-100 rounded-lg animate-pulse" />
        ))}
      </div>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <TableSkeleton rows={6} cols={6} />
      </div>
    </div>
  )
}
