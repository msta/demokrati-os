import { lazy, Suspense } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { AccessibleChart } from '~/components/charts/primitives/AccessibleChart'
import { DataSourceCitation } from '~/components/ui/DataSourceCitation'
import { TopicConnections } from '~/components/layout/TopicConnections'
import { ChartSkeleton } from '~/components/ui/LoadingSkeleton'
import { getTopicContent, getTopicData, getTopicMeta, getPublishedTopics } from '~/lib/content/topics'
import type {
  PopulationDataPoint,
  TimeSeriesDataPoint,
  Topic,
  TopicSummary,
  WorkforceDataPoint,
} from '~/lib/data/schemas'

const PopulationPyramid = lazy(() =>
  import('~/components/charts/PopulationPyramid').then((m) => ({ default: m.PopulationPyramid }))
)
const TrendLineChart = lazy(() =>
  import('~/components/charts/TrendLineChart').then((m) => ({ default: m.TrendLineChart }))
)
const StackedAreaChart = lazy(() =>
  import('~/components/charts/StackedAreaChart').then((m) => ({ default: m.StackedAreaChart }))
)

const loadTopicData = createServerFn({ method: 'GET' })
  .inputValidator((slug: unknown) => slug as string)
  .handler(async ({ data: slug }) => {
    const topic = getTopicMeta(slug)
    if (!topic || topic.status !== 'published') {
      throw new Error('Topic not found')
    }

    const content = getTopicContent(slug)

    const visualizationData: Record<string, unknown[]> = {}
    for (const viz of topic.visualizations) {
      visualizationData[viz.id] = getTopicData(slug, viz.dataFile)
    }

    const allTopics = getPublishedTopics()
    const relatedTopics = allTopics
      .filter((t) => t.slug !== slug)
      .slice(0, 3)

    return {
      topic,
      content: content || '',
      visualizationData,
      relatedTopics,
    }
  })

export const Route = createFileRoute('/emner/$topicSlug')({
  loader: async ({ params }) => {
    return loadTopicData({ data: params.topicSlug })
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.topic.title} — Demokrati OS` },
          { name: 'description', content: loaderData.topic.subtitle },
          { property: 'og:title', content: `${loaderData.topic.title} — Demokrati OS` },
          { property: 'og:description', content: loaderData.topic.subtitle },
          { property: 'og:url', content: `https://demokrati-os.dk/emner/${loaderData.topic.slug}` },
        ]
      : [],
  }),
  component: TopicDetailPage,
  errorComponent: TopicError,
})

function TopicError() {
  return (
    <main id="main-content" className="mx-auto max-w-[var(--container-max)] px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-bold text-primary-900">Emne ikke fundet</h1>
      <p className="mt-2 text-primary-600">
        Det valgte emne kunne ikke findes. Prøv at gå tilbage til oversigten.
      </p>
    </main>
  )
}

function TopicDetailPage() {
  const { topic, content, visualizationData, relatedTopics } = Route.useLoaderData()

  return (
    <main id="main-content" className="mx-auto max-w-[var(--container-max)] px-4 py-8 sm:px-6">
      {/* Breadcrumbs */}
      <nav aria-label="Sti" className="mb-6 text-sm text-primary-500">
        <a href="/emner" className="hover:text-primary-700">Emner</a>
        <span className="mx-2">/</span>
        <span className="text-primary-800">{topic.title}</span>
      </nav>

      {/* Hero */}
      <header className="mb-10">
        <h1 className="text-3xl font-bold text-primary-900 sm:text-4xl">
          {topic.title}
        </h1>
        <p className="mt-3 text-lg text-primary-600">
          {topic.subtitle}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {topic.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-primary-100 px-3 py-1 text-sm text-primary-700">
              {tag}
            </span>
          ))}
        </div>
      </header>

      {/* Narrative content */}
      <article className="prose prose-primary max-w-none mb-12">
        <TopicNarrative content={content} />
      </article>

      {/* Visualizations */}
      <section aria-label="Visualiseringer" className="space-y-12 mb-12">
        {topic.visualizations.map((viz) => (
          <VisualizationSection
            key={viz.id}
            viz={viz}
            data={visualizationData[viz.id] || []}
          />
        ))}
      </section>

      {/* Political context */}
      {topic.politicalContext && (
        <PoliticalContextSection context={topic.politicalContext as Record<string, unknown>} />
      )}

      {/* Data sources */}
      <DataSourceCitation sources={topic.dataSources} className="mb-12" />

      {/* Topic connections */}
      {topic.connections && topic.connections.length > 0 && (
        <TopicConnections connections={topic.connections} />
      )}

      {/* Related topics */}
      {relatedTopics.length > 0 && (
        <section aria-label="Relaterede emner" className="mb-12">
          <h2 className="text-xl font-semibold text-primary-900 mb-4">Relaterede emner</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedTopics.map((rt) => (
              <a
                key={rt.slug}
                href={`/emner/${rt.slug}`}
                className="rounded-lg border border-primary-100 p-4 hover:border-primary-300"
              >
                <h3 className="font-medium text-primary-900">{rt.title}</h3>
                <p className="mt-1 text-sm text-primary-600">{rt.subtitle}</p>
              </a>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

function TopicNarrative({ content }: { content: string }) {
  // Simple markdown-to-HTML rendering for MDX content
  // In production, this would use a proper MDX compiler
  const lines = content.split('\n')
  const elements: React.ReactNode[] = []
  let i = 0

  for (const line of lines) {
    i++
    if (line.startsWith('## ')) {
      elements.push(<h2 key={i} className="text-2xl font-bold text-primary-900 mt-8 mb-3">{line.slice(3)}</h2>)
    } else if (line.startsWith('### ')) {
      elements.push(<h3 key={i} className="text-xl font-semibold text-primary-800 mt-6 mb-2">{line.slice(4)}</h3>)
    } else if (line.startsWith('- ')) {
      elements.push(<li key={i} className="ml-4 text-primary-700">{line.slice(2)}</li>)
    } else if (line.trim() === '') {
      continue
    } else {
      elements.push(<p key={i} className="text-primary-700 mb-4 leading-relaxed">{line}</p>)
    }
  }

  return <div>{elements}</div>
}

function renderChart(viz: Topic['visualizations'][0], data: unknown[], width: number, height: number) {
  switch (viz.type) {
    case 'population-pyramid':
      return <PopulationPyramid data={data as PopulationDataPoint[]} width={width} height={height} />
    case 'trend-line':
      return (
        <TrendLineChart
          data={data as TimeSeriesDataPoint[]}
          width={width}
          height={height}
          title={viz.title}
          unit={(viz.config.unit as string) || ''}
        />
      )
    case 'stacked-area':
      return <StackedAreaChart data={data as WorkforceDataPoint[]} width={width} height={height} />
    default:
      return (
        <div className="flex items-center justify-center p-8 text-primary-500">
          Visualiseringstype &quot;{viz.type}&quot; er ikke implementeret endnu.
        </div>
      )
  }
}

function VisualizationSection({
  viz,
  data,
}: {
  viz: Topic['visualizations'][0]
  data: unknown[]
}) {
  if (data.length === 0) {
    return <ChartSkeleton />
  }

  return (
    <div>
      <AccessibleChart
        title={viz.title}
        description={viz.description}
        accessibilityLabel={viz.accessibilityLabel}
      >
        {({ width, height }) => (
          <Suspense fallback={<ChartSkeleton />}>
            {renderChart(viz, data, width, height)}
          </Suspense>
        )}
      </AccessibleChart>

      {/* Interpretive guidance */}
      {viz.interpretiveGuidance && (
        <div className="mt-3 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-800">
          <strong>Hvad viser dette?</strong> {viz.interpretiveGuidance}
        </div>
      )}

      {/* Common misconceptions */}
      {viz.commonMisconceptions && viz.commonMisconceptions.length > 0 && (
        <div className="mt-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <strong>Bemærk:</strong>
          <ul className="mt-1 list-disc pl-4">
            {viz.commonMisconceptions.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function PoliticalContextSection({ context }: { context: Record<string, unknown> }) {
  const relevance = context.relevance as string | undefined
  const voteRefs = (context.voteReferences || context.relevantVotes || []) as Array<{
    id?: string
    afstemningId?: number
    title: string
    date: string
    description?: string
    result?: string
    topicRelevance?: string
  }>
  const keyPoliticians = (context.keyPoliticians || []) as Array<{
    aktørId: number
    name: string
    party: string
    role: string
  }>

  return (
    <section aria-label="Politisk kontekst" className="mb-12">
      <h2 className="text-xl font-semibold text-primary-900 mb-4">Politisk kontekst</h2>

      {relevance && (
        <p className="text-primary-700 mb-6 leading-relaxed">{relevance}</p>
      )}

      {voteRefs.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-medium text-primary-800 mb-3">Relevante afstemninger</h3>
          <div className="space-y-3">
            {voteRefs.map((vote) => (
              <div
                key={vote.id || vote.afstemningId || vote.title}
                className="rounded-lg border border-primary-100 p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h4 className="font-medium text-primary-900">{vote.title}</h4>
                    {(vote.description || vote.topicRelevance) && (
                      <p className="mt-1 text-sm text-primary-600">
                        {vote.description || vote.topicRelevance}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-shrink-0 flex-col items-end gap-1">
                    <span className="text-xs text-primary-500">
                      {new Date(vote.date).toLocaleDateString('da-DK')}
                    </span>
                    {vote.result && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          vote.result === 'vedtaget'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {vote.result === 'vedtaget' ? 'Vedtaget' : 'Forkastet'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {keyPoliticians.length > 0 && (
        <div>
          <h3 className="text-lg font-medium text-primary-800 mb-3">Nøglepolitikere</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {keyPoliticians.map((pol) => (
              <a
                key={pol.aktørId}
                href={`/politikere/${pol.aktørId}`}
                className="rounded-lg border border-primary-100 p-3 hover:border-primary-300"
              >
                <p className="font-medium text-primary-900">{pol.name}</p>
                <p className="text-sm text-primary-600">
                  {pol.party} — {pol.role}
                </p>
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
