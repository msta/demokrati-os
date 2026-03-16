interface LegendItem {
  label: string
  color: string
}

interface ChartLegendProps {
  items: LegendItem[]
  className?: string
}

export function ChartLegend({ items, className = '' }: ChartLegendProps) {
  return (
    <div
      className={`flex flex-wrap gap-x-4 gap-y-1 ${className}`}
      role="list"
      aria-label="Forklaring"
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-center gap-1.5"
          role="listitem"
        >
          <span
            className="inline-block h-3 w-3 rounded-sm"
            style={{ backgroundColor: item.color }}
            aria-hidden="true"
          />
          <span className="text-xs text-primary-700">{item.label}</span>
        </div>
      ))}
    </div>
  )
}
