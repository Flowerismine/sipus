import { TableSkeleton } from '@/components/ui/LoadingSpinner'

export default function MembersLoading() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-gray-200 rounded-lg animate-pulse" />
          <div className="h-4 w-64 bg-gray-100 rounded animate-pulse" />
        </div>
        <div className="h-10 w-36 bg-gray-200 rounded-lg animate-pulse" />
      </div>
      <div className="flex gap-3">
        <div className="h-10 w-64 bg-gray-100 rounded-lg animate-pulse" />
        <div className="h-10 w-32 bg-gray-100 rounded-lg animate-pulse" />
      </div>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <TableSkeleton rows={8} cols={6} />
      </div>
    </div>
  )
}
