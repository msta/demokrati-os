import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { TopicCard } from '~/components/layout/TopicCard'
import { getPublishedTopics } from '~/lib/content/topics'

const loadIndex = createServerFn({ method: 'GET' }).handler(async () => {
  const allTopics = getPublishedTopics()
  return {
    featuredTopics: allTopics.slice(0, 3),
    allTopics,
  }
})

export const Route = createFileRoute('/')({
  loader: async () => loadIndex(),
  head: () => ({
    meta: [
      { title: 'Demokrati OS — Forstå det danske samfund gennem data' },
      { name: 'description', content: 'Udforsk dansk politik og samfund med interaktive datavisualiseringer. Demografi, sundhed, boligmarked og politisk ansvarlighed gjort tilgængeligt for alle.' },
      { property: 'og:title', content: 'Demokrati OS — Forstå det danske samfund' },
      { property: 'og:description', content: 'Interaktive datavisualiseringer om dansk samfund og politik' },
      { property: 'og:url', content: 'https://demokrati-os.dk/' },
    ],
  }),
  component: HomePage,
})

function HomePage() {
  const { featuredTopics, allTopics } = Route.useLoaderData()

  return (
    <main id="main-content">
      {/* Hero section */}
      <section className="bg-gradient-to-b from-primary-50 to-white px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-[var(--container-max)] text-center">
          <h1 className="text-4xl font-bold tracking-tight text-primary-900 sm:text-5xl">
            Demokrati OS
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-primary-600">
            Forstå det danske samfund gennem data og indsigt.
            Vi gør komplekse emner tilgængelige, så du kan træffe informerede valg.
          </p>
          <a
            href="/emner"
            className="mt-8 inline-block rounded-lg bg-primary-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-primary-800"
          >
            Udforsk emner
          </a>
        </div>
      </section>

      {/* Featured topics */}
      {featuredTopics.length > 0 && (
        <section className="mx-auto max-w-[var(--container-max)] px-4 py-12 sm:px-6" aria-label="Fremhævede emner">
          <h2 className="text-2xl font-bold text-primary-900">Fremhævede emner</h2>
          <p className="mt-2 text-primary-600">
            De vigtigste emner lige nu
          </p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredTopics.map((topic) => (
              <TopicCard key={topic.slug} topic={topic} />
            ))}
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="bg-primary-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-[var(--container-max)]">
          <h2 className="text-2xl font-bold text-primary-900 text-center">
            Hvordan virker det?
          </h2>
          <div className="mt-8 grid gap-8 sm:grid-cols-3">
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-200 text-xl font-bold text-primary-800">
                1
              </div>
              <h3 className="mt-4 font-semibold text-primary-900">Vælg et emne</h3>
              <p className="mt-2 text-sm text-primary-600">
                Udforsk emner som demografi, sundhed, boligmarked og politik.
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-200 text-xl font-bold text-primary-800">
                2
              </div>
              <h3 className="mt-4 font-semibold text-primary-900">Se data</h3>
              <p className="mt-2 text-sm text-primary-600">
                Interaktive visualiseringer gør komplekse data nemme at forstå.
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-200 text-xl font-bold text-primary-800">
                3
              </div>
              <h3 className="mt-4 font-semibold text-primary-900">Forstå sammenhænge</h3>
              <p className="mt-2 text-sm text-primary-600">
                Se hvordan emner hænger sammen og hvad det betyder for dit valg.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* All topics */}
      {allTopics.length > 3 && (
        <section className="mx-auto max-w-[var(--container-max)] px-4 py-12 sm:px-6" aria-label="Alle emner">
          <h2 className="text-2xl font-bold text-primary-900">Alle emner</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {allTopics.slice(3).map((topic) => (
              <TopicCard key={topic.slug} topic={topic} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
