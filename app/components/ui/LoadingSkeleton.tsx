interface LoadingSkeletonProps {
  lines?: number
  className?: string
}

export function LoadingSkeleton({ lines = 3, className = '' }: LoadingSkeletonProps) {
  return (
    <div className={`animate-pulse space-y-3 ${className}`} role="status" aria-label="Indlæser...">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={`skeleton-${i}`}
          className="h-4 rounded bg-primary-100"
          style={{ width: `${100 - i * 15}%` }}
        />
      ))}
      <span className="sr-only">Indlæser...</span>
    </div>
  )
}

export function ChartSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse ${className}`} role="status" aria-label="Indlæser visualisering...">
      <div className="h-5 w-48 rounded bg-primary-100" />
      <div className="mt-2 h-3 w-72 rounded bg-primary-100" />
      <div className="mt-4 h-64 rounded-lg bg-primary-50" />
      <span className="sr-only">Indlæser visualisering...</span>
    </div>
  )
}
