import { formatShortDate } from '~/lib/utils/formatting'

interface DataSource {
  id: string
  name: string
  url: string
  citation?: string
  description?: string
  retrievedAt?: string
  license?: string
  [key: string]: unknown
}

interface DataSourceCitationProps {
  sources: DataSource[]
  className?: string
}

export function DataSourceCitation({ sources, className = '' }: DataSourceCitationProps) {
  if (!sources || sources.length === 0) return null

  return (
    <aside className={`rounded-lg border border-primary-100 bg-primary-50 px-4 py-3 ${className}`} aria-label="Datakilder">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-primary-500">
        Kilder
      </h4>
      <ul className="mt-1.5 space-y-1">
        {sources.map((source) => (
          <li key={source.id} className="text-sm text-primary-700">
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline decoration-primary-300 hover:decoration-primary-500"
            >
              {source.name}
            </a>
            {(source.citation || source.description) && (
              <span className="text-primary-500">
                {' '}— {source.citation || source.description}
              </span>
            )}
            {source.retrievedAt && (
              <span className="ml-1 text-xs text-primary-400">
                (hentet {formatShortDate(source.retrievedAt)})
              </span>
            )}
          </li>
        ))}
      </ul>
    </aside>
  )
}
