# Route Contracts: Danish Society Insights Platform

**Branch**: `001-danish-society-insights` | **Date**: 2026-03-15

## Route Map

| Route | File | Purpose | Loader Data |
|-------|------|---------|-------------|
| `/` | `app/routes/index.tsx` | Landing page with featured topics | Published topics list |
| `/emner` | `app/routes/emner/index.tsx` | All topics listing | All published topics with metadata |
| `/emner/:topicSlug` | `app/routes/emner/$topicSlug.tsx` | Individual topic with visualizations | Topic content, data files, political context |
| `/politikere` | `app/routes/politikere/index.tsx` | Politicians listing with search | Politicians from ODA API |
| `/politikere/:politicianId` | `app/routes/politikere/$politicianId.tsx` | Individual politician profile | Politician details, voting history from ODA |
| `/om` | `app/routes/om.tsx` | About page (mission, methodology, sources) | Static content |

## Route Details

### `GET /` — Landing Page

**Loader**: Reads published topics from `content/topics/*/meta.json`, sorted by priority.

**Response shape**:
```typescript
interface IndexLoaderData {
  featuredTopics: TopicSummary[]  // Top 3 by priority
  allTopics: TopicSummary[]      // All published topics
}

interface TopicSummary {
  slug: string
  title: string
  subtitle: string
  heroImage?: string
  tags: string[]
  updatedAt: string
  visualizationCount: number
}
```

**SEO**: Danish meta tags, Open Graph for social sharing, structured data (JSON-LD).

---

### `GET /emner` — Topics Listing

**Loader**: Same as landing page but displays all topics with filtering.

**Response shape**:
```typescript
interface TopicsLoaderData {
  topics: TopicSummary[]
  tags: string[]              // All unique tags for filtering
}
```

**Search params**: `?tag=demografi` for filtering by tag.

---

### `GET /emner/:topicSlug` — Topic Detail

**Loader**: Reads topic content (MDX + metadata + data files), fetches political context from ODA API.

**Response shape**:
```typescript
interface TopicLoaderData {
  topic: Topic                // Full topic metadata
  content: string             // Compiled MDX content
  visualizationData: Record<string, unknown[]>  // Data keyed by visualization ID
  politicalContext?: {
    votes: EnrichedVoteRecord[]
    keyPoliticians: EnrichedPolitician[]
    relatedCases: CaseReference[]
  }
  relatedTopics: TopicSummary[]  // Connected topics
  breadcrumbs: Breadcrumb[]
}

interface EnrichedVoteRecord extends VoteReference {
  voteBreakdown: {
    for: number
    imod: number
    fraværende: number
  }
}

interface EnrichedPolitician extends PoliticianRef {
  photoUrl?: string
  recentVotes: VoteRecord[]   // Last 5 relevant votes
}
```

**Error handling**:
- 404 if `topicSlug` doesn't match any published topic
- Graceful degradation if ODA API is unavailable (show topic without political context)

---

### `GET /politikere` — Politicians Listing

**Loader**: Fetches politicians from ODA API via server function. Cached 1 hour.

**Response shape**:
```typescript
interface PoliticiansLoaderData {
  politicians: PoliticianSummary[]
  parties: Party[]
}

interface PoliticianSummary {
  id: number
  name: string
  party: Party
  role?: string
  photoUrl?: string
}
```

**Search params**: `?parti=A` for party filter, `?q=søgning` for name search.

---

### `GET /politikere/:politicianId` — Politician Detail

**Loader**: Fetches politician details, voting history, and speeches from ODA API via server functions.

**Response shape**:
```typescript
interface PoliticianLoaderData {
  politician: Politician
  votingHistory: VoteRecord[]
  speeches: SpeechRecord[]
  topicRelevance: TopicRelevance[]  // Which platform topics this politician is active on
  breadcrumbs: Breadcrumb[]
}

interface TopicRelevance {
  topicSlug: string
  topicTitle: string
  relevantVoteCount: number
  position: string            // Brief summary of their stance
}
```

**Error handling**:
- 404 if `politicianId` doesn't match an ODA actor
- Timeout fallback if ODA API is slow (show cached data or loading state)

---

### `GET /om` — About Page

**Loader**: None (static content).

**Content**: Mission statement, methodology, data sources with links, team/creator info, contact.

## Shared Layout (`__root.tsx`)

**Components**:
- Navigation bar with route links (Emner, Politikere, Om)
- Mobile-responsive hamburger menu
- Footer with data source credits, last updated timestamp, GitHub link
- Skip-to-content link (accessibility)
- Language indicator (Danish)

**Meta**:
- `<html lang="da">` for Danish language
- Viewport meta for responsive design
- Favicon and PWA manifest

## Server Functions

```typescript
// Data fetching server functions (called from route loaders)

// DST StatBank API proxy
const fetchDSTData = createServerFn({ method: 'GET' })
  .validator(dstRequestSchema)
  .handler(async ({ data }) => {
    // Fetch from api.statbank.dk/v1/data/{table}/JSONSTAT
    // Parse JSON-stat response
    // Transform to typed data points
    // Cache with stale-while-revalidate
  })

// ODA Parliament API proxy
const fetchODAData = createServerFn({ method: 'GET' })
  .validator(odaRequestSchema)
  .handler(async ({ data }) => {
    // Fetch from oda.ft.dk/api/{entity}
    // Parse OData response
    // Transform to typed records
    // Cache 1 hour
  })

// Politician voting history
const fetchPoliticianVotes = createServerFn({ method: 'GET' })
  .validator(z.object({ aktørId: z.number() }))
  .handler(async ({ data }) => {
    // Fetch from oda.ft.dk/api/Stemme?$filter=aktørid eq {id}
  })
```

## Link and Navigation Patterns

```typescript
// Type-safe links via TanStack Router
<Link to="/emner/$topicSlug" params={{ topicSlug: "demografisk-udvikling" }}>
  Den Demografiske Udvikling
</Link>

<Link to="/politikere/$politicianId" params={{ politicianId: "1234" }}>
  Politiker Navn
</Link>

// Breadcrumbs
interface Breadcrumb {
  label: string   // Danish label
  to: string      // Route path
}
// Example: [{ label: "Emner", to: "/emner" }, { label: "Den Demografiske Udvikling", to: "/emner/demografisk-udvikling" }]
```
