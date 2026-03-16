import type { TopicConnectionRef } from '~/lib/data/schemas'

interface TopicConnectionsProps {
  connections: TopicConnectionRef[]
}

const strengthStyles: Record<TopicConnectionRef['strength'], string> = {
  strong: 'border-green-500 border-solid',
  moderate: 'border-yellow-500 border-solid',
  emerging: 'border-blue-300 border-dashed',
}

const strengthLabels: Record<TopicConnectionRef['strength'], string> = {
  strong: 'Staerk forbindelse',
  moderate: 'Moderat forbindelse',
  emerging: 'Ny forbindelse',
}

export function TopicConnections({ connections }: TopicConnectionsProps) {
  if (!connections || connections.length === 0) {
    return null
  }

  return (
    <section aria-label="Forbundne emner" className="mb-12">
      <h2 className="text-xl font-semibold text-primary-900 mb-4">
        Forbundne emner
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {connections.map((connection) => (
          <a
            key={connection.targetSlug}
            href={`/emner/${connection.targetSlug}`}
            className={`block rounded-lg border-2 p-4 transition-shadow hover:shadow-md ${strengthStyles[connection.strength]}`}
            data-strength={connection.strength}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-lg font-medium text-primary-900 capitalize">
                {connection.targetSlug.replace(/-/g, ' ')}
              </span>
              <span
                className="flex-shrink-0 text-lg"
                aria-label={
                  connection.bidirectional
                    ? 'Gensidig forbindelse'
                    : 'Ensidig forbindelse'
                }
              >
                {connection.bidirectional ? '↔' : '→'}
              </span>
            </div>

            <p className="text-sm text-primary-700 leading-relaxed">
              {connection.relationship}
            </p>

            {connection.supportingData && (
              <p className="mt-2 text-xs text-primary-500 italic leading-relaxed">
                {connection.supportingData}
              </p>
            )}

            <span className="mt-3 inline-block rounded-full bg-primary-50 px-2 py-0.5 text-xs text-primary-600">
              {strengthLabels[connection.strength]}
            </span>
          </a>
        ))}
      </div>
    </section>
  )
}
