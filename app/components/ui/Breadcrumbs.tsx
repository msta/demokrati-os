interface BreadcrumbItem {
  label: string
  to: string
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[]
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  if (!items || items.length === 0) {
    return null
  }

  return (
    <nav aria-label="Sti" className="mb-6 text-sm text-primary-500">
      {items.map((item, index) => {
        const isLast = index === items.length - 1

        return (
          <span key={item.to}>
            {index > 0 && <span className="mx-2">/</span>}
            {isLast ? (
              <span className="text-primary-800">{item.label}</span>
            ) : (
              <a href={item.to} className="hover:text-primary-700">
                {item.label}
              </a>
            )}
          </span>
        )
      })}
    </nav>
  )
}
