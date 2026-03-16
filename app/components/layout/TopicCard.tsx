import { Link } from '@tanstack/react-router'
import type { TopicSummary } from '~/lib/data/schemas'
import { formatShortDate } from '~/lib/utils/formatting'

interface TopicCardProps {
  topic: TopicSummary
}

export function TopicCard({ topic }: TopicCardProps) {
  return (
    <Link
      to="/emner/$topicSlug"
      params={{ topicSlug: topic.slug }}
      className="group block rounded-xl border border-primary-100 bg-white p-6 shadow-sm transition-all hover:border-primary-300 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold text-primary-900 group-hover:text-primary-700">
            {topic.title}
          </h3>
          <p className="mt-1 text-sm text-primary-600 line-clamp-2">
            {topic.subtitle}
          </p>
        </div>
        <span className="flex-shrink-0 rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-medium text-primary-700">
          {topic.visualizationCount} {topic.visualizationCount === 1 ? 'visualisering' : 'visualiseringer'}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {topic.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-md bg-primary-50 px-2 py-0.5 text-xs text-primary-600"
          >
            {tag}
          </span>
        ))}
      </div>

      <p className="mt-3 text-xs text-primary-400">
        Opdateret {formatShortDate(topic.updatedAt)}
      </p>
    </Link>
  )
}
