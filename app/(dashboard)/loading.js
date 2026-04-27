// app/(dashboard)/loading.js
import { CardSkeleton } from '@/components/ui/LoadingSpinner'

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      {/* Page title skeleton */}
      <div className="animate-pulse space-y-2">
        <div className="h-7 w-48 bg-gray-200 rounded-lg" />
        <div className="h-4 w-64 bg-gray-100 rounded" />
      </div>
      {/* Stats skeleton */}
      <CardSkeleton count={6} />
      {/* Table skeleton */}
      <div className="card h-64 animate-pulse bg-gray-50" />
    </div>
  )
}
