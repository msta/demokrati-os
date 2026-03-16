import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getAllParties, getPoliticians } from '~/lib/data/oda-client'
import type { Party, PoliticianSummary } from '~/lib/data/schemas'

const loadPoliticians = createServerFn({ method: 'GET' }).handler(async () => {
  const [politicians, parties] = await Promise.all([
    getPoliticians(),
    getAllParties(),
  ])
  return { politicians, parties }
})

export const Route = createFileRoute('/politikere/')({
  loader: async () => loadPoliticians(),
  head: () => ({
    meta: [
      { title: 'Politikere — Demokrati OS' },
      { name: 'description', content: 'Se folketingsmedlemmer, deres afstemningshistorik og taler. Hold politikere ansvarlige med data fra Folketingets åbne data.' },
      { property: 'og:title', content: 'Politikere — Demokrati OS' },
      { property: 'og:description', content: 'Folketingsmedlemmer, afstemninger og taler fra Folketingets åbne data' },
      { property: 'og:url', content: 'https://demokrati-os.dk/politikere' },
    ],
  }),
  component: PoliticiansListingPage,
})

function PoliticiansListingPage() {
  const { politicians, parties } = Route.useLoaderData()
  const { parti, q } = Route.useSearch() as { parti?: string; q?: string }

  const filtered = politicians.filter((p) => {
    if (parti && p.party.letter !== parti) return false
    if (q && !p.name.toLowerCase().includes(q.toLowerCase())) return false
    return true
  })

  return (
    <main id="main-content" className="mx-auto max-w-[var(--container-max)] px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-primary-900">Politikere</h1>
      <p className="mt-2 text-lg text-primary-600">
        Udforsk danske folketingsmedlemmer og deres aktivitet
      </p>

      {/* Search */}
      <div className="mt-6">
        <label htmlFor="politician-search" className="sr-only">
          Sog efter navn
        </label>
        <form action="/politikere" method="get">
          {parti && <input type="hidden" name="parti" value={parti} />}
          <input
            id="politician-search"
            name="q"
            type="search"
            placeholder="Sog efter navn..."
            defaultValue={q || ''}
            className="w-full max-w-md rounded-lg border border-primary-200 px-4 py-2 text-primary-900 placeholder-primary-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
        </form>
      </div>

      {/* Party filter chips */}
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrer efter parti">
        <a
          href={q ? `/politikere?q=${encodeURIComponent(q)}` : '/politikere'}
          className={`rounded-full px-3 py-1 text-sm transition-colors ${
            !parti
              ? 'bg-primary-900 text-white'
              : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
          }`}
        >
          Alle
        </a>
        {parties.map((party) => (
          <a
            key={party.letter}
            href={`/politikere?parti=${encodeURIComponent(party.letter)}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
            className={`rounded-full px-3 py-1 text-sm transition-colors ${
              parti === party.letter
                ? 'text-white'
                : 'bg-primary-100 text-primary-700 hover:bg-primary-200'
            }`}
            style={parti === party.letter ? { backgroundColor: party.color } : undefined}
          >
            {party.shortName} ({party.letter})
          </a>
        ))}
      </div>

      {/* Politicians grid */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((politician) => (
          <PoliticianCard key={politician.id} politician={politician} />
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="mt-8 text-center text-primary-500">
          Ingen politikere fundet
          {parti ? ` i parti "${parti}"` : ''}
          {q ? ` med navn "${q}"` : ''}
          .
        </p>
      )}
    </main>
  )
}

function PoliticianCard({ politician }: { politician: PoliticianSummary }) {
  return (
    <a
      href={`/politikere/${politician.id}`}
      className="group rounded-lg border border-primary-100 p-4 transition-colors hover:border-primary-300 hover:bg-primary-50"
    >
      {/* Photo placeholder */}
      <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-primary-100 text-2xl font-bold text-primary-400">
        {politician.name.charAt(0)}
      </div>

      <h2 className="text-center text-lg font-semibold text-primary-900 group-hover:text-primary-700">
        {politician.name}
      </h2>

      {/* Party badge */}
      <div className="mt-2 flex justify-center">
        <span
          className="rounded-full px-3 py-0.5 text-xs font-medium text-white"
          style={{ backgroundColor: politician.party.color }}
        >
          {politician.party.name} ({politician.party.letter})
        </span>
      </div>
    </a>
  )
}
