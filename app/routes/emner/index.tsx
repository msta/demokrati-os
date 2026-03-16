import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { TopicCard } from '~/components/layout/TopicCard'
import { getAllTags, getPublishedTopics } from '~/lib/content/topics'

const loadTopics = createServerFn({ method: 'GET' }).handler(async () => {
  return {
    topics: getPublishedTopics(),
    tags: getAllTags(),
  }
})

export const Route = createFileRoute('/emner/')({
  loader: async () => loadTopics(),
  head: () => ({
    meta: [
      { title: 'Emner — Demokrati OS' },
      { name: 'description', content: 'Udforsk emner om det danske samfund: demografi, sundhed, boligmarked, arbejdsmarked og mere. Alle data fra offentlige kilder.' },
      { property: 'og:title', content: 'Emner — Demokrati OS' },
      { property: 'og:description', content: 'Udforsk emner om det danske samfund med interaktive visualiseringer' },
      { property: 'og:url', content: 'https://demokrati-os.dk/emner' },
    ],
  }),
  component: TopicsListingPage,
})

function TopicsListingPage() {
  const { topics, tags } = Route.useLoaderData()
  const { tag } = Route.useSearch() as { tag?: string }

  const filteredTopics = tag
    ? topics.filter((t) => t.tags.includes(tag))
    : topics

  return (
    <main id="main-content" className="mx-auto max-w-[var(--container-max)] px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-primary-900">Emner</h1>
      <p className="mt-2 text-lg text-primary-600">
        Udforsk emner om det danske samfund og politik
      </p>

      {/* Tag filter */}
      {tags.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filtrer efter emne">
          <a
            href="/emner"
            className={`rounded-full px-3 py-1 text-sm transition-colors ${
              !tag
                ? 'bg-primary-900 text-white'
                : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
            }`}
          >
            Alle
          </a>
          {tags.map((t) => (
            <a
              key={t}
              href={`/emner?tag=${encodeURIComponent(t)}`}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                tag === t
                  ? 'bg-primary-900 text-white'
                  : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
              }`}
            >
              {t}
            </a>
          ))}
        </div>
      )}

      {/* Topic grid */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredTopics.map((topic) => (
          <TopicCard key={topic.slug} topic={topic} />
        ))}
      </div>

      {filteredTopics.length === 0 && (
        <p className="mt-8 text-center text-primary-500">
          Ingen emner fundet{tag ? ` med tagget "${tag}"` : ''}.
        </p>
      )}
    </main>
  )
}
