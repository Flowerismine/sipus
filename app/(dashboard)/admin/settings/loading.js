export default function SettingsLoading() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-2">
        <div className="h-7 w-36 bg-gray-200 rounded-lg animate-pulse" />
        <div className="h-4 w-52 bg-gray-100 rounded animate-pulse" />
      </div>
      {/* Tab skeleton */}
      <div className="flex gap-2 border-b border-gray-200">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-9 w-36 bg-gray-100 rounded-t-lg animate-pulse" />
        ))}
      </div>
      {/* Form skeleton */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-4 w-32 bg-gray-200 rounded animate-pulse" />
            <div className="h-10 bg-gray-100 rounded-lg animate-pulse" />
          </div>
        ))}
        <div className="h-10 w-28 bg-gray-200 rounded-lg animate-pulse" />
      </div>
    </div>
  )
}
