import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getPolitician } from '~/lib/data/oda-client'
import type { Politician, SpeechRecord, VoteRecord } from '~/lib/data/schemas'

const loadPolitician = createServerFn({ method: 'GET' })
  .inputValidator((id: unknown) => id as string)
  .handler(async ({ data: id }) => {
    const numericId = parseInt(id, 10)
    if (isNaN(numericId)) {
      throw new Error('Invalid politician ID')
    }
    const politician = await getPolitician(numericId)
    return { politician }
  })

export const Route = createFileRoute('/politikere/$politicianId')({
  loader: async ({ params }) => {
    return loadPolitician({ data: params.politicianId })
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.politician.name} — Demokrati OS` },
          { name: 'description', content: `Se ${loaderData.politician.name}s (${loaderData.politician.party.name}) afstemningshistorik og taler i Folketinget.` },
          { property: 'og:title', content: `${loaderData.politician.name} — Demokrati OS` },
          { property: 'og:description', content: `Afstemninger og taler fra ${loaderData.politician.name} (${loaderData.politician.party.name})` },
        ]
      : [],
  }),
  component: PoliticianDetailPage,
  errorComponent: PoliticianError,
})

function PoliticianError() {
  return (
    <main id="main-content" className="mx-auto max-w-[var(--container-max)] px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-bold text-primary-900">Politiker ikke fundet</h1>
      <p className="mt-2 text-primary-600">
        Den valgte politiker kunne ikke findes. Prove at ga tilbage til oversigten.
      </p>
      <a
        href="/politikere"
        className="mt-4 inline-block rounded-lg bg-primary-900 px-4 py-2 text-white hover:bg-primary-800"
      >
        Tilbage til politikere
      </a>
    </main>
  )
}

function PoliticianDetailPage() {
  const { politician } = Route.useLoaderData()

  return (
    <main id="main-content" className="mx-auto max-w-[var(--container-max)] px-4 py-8 sm:px-6">
      {/* Breadcrumbs */}
      <nav aria-label="Sti" className="mb-6 text-sm text-primary-500">
        <a href="/politikere" className="hover:text-primary-700">Politikere</a>
        <span className="mx-2">/</span>
        <span className="text-primary-800">{politician.name}</span>
      </nav>

      {/* Hero */}
      <header className="mb-10 flex items-start gap-6">
        {/* Photo placeholder */}
        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-primary-100 text-3xl font-bold text-primary-400">
          {politician.name.charAt(0)}
        </div>
        <div>
          <h1 className="text-3xl font-bold text-primary-900 sm:text-4xl">
            {politician.name}
          </h1>
          <div className="mt-2">
            <span
              className="inline-block rounded-full px-4 py-1 text-sm font-medium text-white"
              style={{ backgroundColor: politician.party.color }}
            >
              {politician.party.name} ({politician.party.letter})
            </span>
          </div>
        </div>
      </header>

      {/* Voting history */}
      <section aria-label="Afstemninger" className="mb-12">
        <h2 className="text-xl font-semibold text-primary-900 mb-4">Afstemninger</h2>
        {politician.votingHistory.length > 0 ? (
          <div className="space-y-3">
            {politician.votingHistory.map((vote) => (
              <VoteItem key={vote.afstemningId} vote={vote} />
            ))}
          </div>
        ) : (
          <p className="text-primary-500">Ingen afstemninger fundet.</p>
        )}
      </section>

      {/* Speeches */}
      <section aria-label="Taler" className="mb-12">
        <h2 className="text-xl font-semibold text-primary-900 mb-4">Taler</h2>
        {politician.speeches.length > 0 ? (
          <div className="space-y-3">
            {politician.speeches.map((speech) => (
              <SpeechItem key={speech.taleId} speech={speech} />
            ))}
          </div>
        ) : (
          <p className="text-primary-500">Ingen taler fundet.</p>
        )}
      </section>
    </main>
  )
}

function VoteItem({ vote }: { vote: VoteRecord }) {
  const voteConfig = {
    for: { label: 'For', className: 'bg-green-100 text-green-800' },
    imod: { label: 'Imod', className: 'bg-red-100 text-red-800' },
    fraværende: { label: 'Fraværende', className: 'bg-gray-100 text-gray-600' },
  }

  const config = voteConfig[vote.vote]

  return (
    <div className="flex items-center justify-between rounded-lg border border-primary-100 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-primary-900">
          {vote.caseTitle || vote.title || `Afstemning #${vote.afstemningId}`}
        </p>
        <p className="mt-0.5 text-sm text-primary-500">
          {formatDate(vote.date)}
        </p>
      </div>
      <span className={`ml-4 shrink-0 rounded-full px-3 py-0.5 text-xs font-medium ${config.className}`}>
        {config.label}
      </span>
    </div>
  )
}

function SpeechItem({ speech }: { speech: SpeechRecord }) {
  return (
    <div className="rounded-lg border border-primary-100 px-4 py-3">
      <div className="flex items-start justify-between gap-4">
        <p className="font-medium text-primary-900">
          {speech.meetingTitle || `Tale #${speech.taleId}`}
        </p>
        <span className="shrink-0 text-sm text-primary-500">
          {formatDate(speech.date)}
        </span>
      </div>
      {speech.excerpt && (
        <p className="mt-2 text-sm text-primary-600 line-clamp-2">
          {speech.excerpt}
        </p>
      )}
    </div>
  )
}

function formatDate(dateString: string): string {
  if (!dateString) return ''
  try {
    return new Date(dateString).toLocaleDateString('da-DK', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  } catch {
    return dateString
  }
}
