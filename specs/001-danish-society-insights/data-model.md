# Data Model: Danish Society Insights Platform

**Branch**: `001-danish-society-insights` | **Date**: 2026-03-15

## Overview

The data model is organized around **Topics** as the central entity. Topics contain **Visualizations** backed by **Data Sources**. Political context is provided through **Political Records** linked to **Politicians** and **Parties**. **Topic Connections** model relationships between topics.

All entities are stored as typed TypeScript interfaces. Data is persisted as JSON/MDX files in the repository (`content/` directory) and fetched from external APIs at runtime.

## Entity Definitions

### Topic

The central content entity representing a societal or political theme.

```typescript
interface Topic {
  slug: string              // URL-friendly identifier (e.g., "demografisk-udvikling")
  title: string             // Display title in Danish (e.g., "Den Demografiske Udvikling")
  subtitle: string          // Brief description (1-2 sentences)
  heroImage?: string        // Optional hero/cover image path
  publishedAt: string       // ISO 8601 date
  updatedAt: string         // ISO 8601 date (last content update)
  status: "draft" | "published"
  priority: number          // Display order (lower = higher priority)
  tags: string[]            // Categorization tags
  connections: TopicConnectionRef[]  // Related topic references
  visualizations: VisualizationConfig[]  // Chart configurations
  dataSources: DataSourceRef[]  // Sources used in this topic
  politicalContext?: PoliticalContext  // Related political records
}
```

**Storage**: `content/topics/{slug}/meta.json` (metadata) + `content/topics/{slug}/index.mdx` (narrative)

**Validation rules**:
- `slug` must be unique, lowercase, hyphenated, 3-50 characters
- `title` required, 5-200 characters
- `publishedAt` must be valid ISO 8601 date
- `status` must be "draft" or "published" (only "published" topics are publicly visible)
- At least one visualization required for published topics

---

### VisualizationConfig

Configuration for a data visualization within a topic.

```typescript
interface VisualizationConfig {
  id: string                    // Unique within topic (e.g., "population-pyramid")
  type: VisualizationType       // Chart component to render
  title: string                 // Display title in Danish
  description: string           // What the visualization shows and why it matters
  dataFile: string              // Path to data JSON file (relative to topic dir)
  interpretiveGuidance: string  // Plain-language explanation for non-experts
  commonMisconceptions?: string[]  // What this chart does NOT show
  accessibilityLabel: string    // Screen reader description
  sources: DataSourceRef[]      // Specific sources for this visualization
  config: Record<string, unknown>  // Chart-specific configuration
}

type VisualizationType =
  | "population-pyramid"
  | "trend-line"
  | "stacked-area"
  | "grouped-bar"
  | "denmark-map"
  | "voting-record"
  | "timeline"
  | "comparison"
```

**Storage**: Embedded in `Topic.visualizations` array within `meta.json`

**Validation rules**:
- `id` must be unique within the topic
- `type` must match an implemented chart component
- `dataFile` must reference an existing file in the topic's `data/` directory
- `accessibilityLabel` required (WCAG compliance)
- `sources` must reference at least one DataSource

---

### DataPoint (Generic)

Generic data structure for visualization data files. Shape varies by visualization type.

```typescript
// Population data
interface PopulationDataPoint {
  year: number
  ageGroup: string          // e.g., "0-4", "5-9", ..., "95+"
  male: number              // Count
  female: number            // Count
}

// Time series data (healthcare costs, housing prices, etc.)
interface TimeSeriesDataPoint {
  year: number
  quarter?: number          // 1-4 for quarterly data
  value: number
  label: string             // Danish label
  unit: string              // e.g., "mia. kr.", "%", "indeks"
  category?: string         // For multi-series (e.g., expense type)
}

// Workforce composition data
interface WorkforceDataPoint {
  year: number
  employed: number          // Count or percentage
  unemployed: number
  retired: number
  students: number
  other: number
  total: number
}
```

**Storage**: `content/topics/{slug}/data/{dataFile}.json`

**Validation rules**:
- `year` must be between 1900 and 2100
- Numeric values must be non-negative (except for growth rates)
- Data arrays must be sorted by year ascending

---

### DataSourceRef

Reference to an external data source with citation metadata.

```typescript
interface DataSourceRef {
  id: string                // e.g., "dst-folk1a", "oda-afstemning"
  provider: DataProvider
  name: string              // Human-readable name in Danish
  url: string               // Link to source
  tableId?: string          // DST table ID or ODA entity
  retrievedAt: string       // ISO 8601 date of last data retrieval
  license: string           // e.g., "Creative Commons - Attribution"
  citation: string          // Formatted citation string
}

type DataProvider =
  | "dst"                   // Danmarks Statistik
  | "folketinget"           // Danish Parliament
  | "other"                 // Other sources
```

**Storage**: Embedded in `Topic.dataSources` and `VisualizationConfig.sources`

**Validation rules**:
- `url` must be a valid URL
- `retrievedAt` must be valid ISO 8601 date
- `citation` must include provider name

---

### PoliticalContext

Political accountability data linked to a topic.

```typescript
interface PoliticalContext {
  relevantVotes: VoteReference[]     // Key parliamentary votes on this topic
  keyPoliticians: PoliticianRef[]    // Politicians active on this topic
  relatedCases: CaseReference[]      // Parliamentary cases (bills, motions)
}

interface VoteReference {
  afstemningId: number      // ODA API Afstemning ID
  title: string             // Vote title in Danish
  date: string              // ISO 8601 date
  result: "vedtaget" | "forkastet"  // Passed or rejected
  topicRelevance: string    // Why this vote matters to the topic
}

interface PoliticianRef {
  aktørId: number           // ODA API Aktør ID
  name: string
  party: string
  role: string              // e.g., "Sundhedsordfører" (health spokesperson)
}

interface CaseReference {
  sagId: number             // ODA API Sag ID
  title: string
  type: string              // e.g., "Lovforslag", "Beslutningsforslag"
  status: string            // e.g., "Vedtaget", "Forkastet", "Under behandling"
}
```

**Storage**: Embedded in `Topic.politicalContext` within `meta.json`. Full voting records fetched at runtime from ODA API.

---

### Politician (Runtime)

Politician data fetched from ODA API at runtime.

```typescript
interface Politician {
  id: number                // ODA Aktør ID
  name: string
  firstName: string
  lastName: string
  party: Party
  photoUrl?: string
  currentRole?: string
  votingHistory: VoteRecord[]     // Fetched per-topic from ODA
  speeches: SpeechRecord[]        // Fetched from ODA
}

interface VoteRecord {
  afstemningId: number
  date: string
  title: string
  vote: "for" | "imod" | "fraværende"  // For, Against, Absent
  caseTitle: string
}

interface SpeechRecord {
  taleId: number
  date: string
  meetingTitle: string
  excerpt?: string          // First 200 characters
}
```

**Storage**: Runtime only (fetched from ODA API via server functions, cached 1 hour)

---

### Party

Political party metadata.

```typescript
interface Party {
  letter: string            // Party letter (e.g., "A", "B", "V")
  name: string              // Full name (e.g., "Socialdemokratiet")
  color: string             // Hex color for charts (e.g., "#E4002B")
  shortName: string         // Short name (e.g., "S", "V", "SF")
}
```

**Storage**: `content/politicians/parties.json` (static, manually maintained)

---

### TopicConnectionRef

Relationship between two topics.

```typescript
interface TopicConnectionRef {
  targetSlug: string            // Connected topic's slug
  relationship: string         // Description of connection in Danish
  strength: "strong" | "moderate" | "emerging"
  supportingData?: string      // Brief data point supporting the connection
  bidirectional: boolean       // Whether the connection works both ways
}
```

**Storage**: Embedded in `Topic.connections` within `meta.json`

**Validation rules**:
- `targetSlug` must reference an existing topic
- `relationship` required, 10-500 characters
- Bidirectional connections should be defined in both topics

---

## Entity Relationship Diagram

```text
┌─────────────────┐
│     Topic        │
│                  │──────── has many ──────── VisualizationConfig
│  slug (PK)       │                              │
│  title           │                              │── references ── DataSourceRef
│  status          │                              │
│  connections[]   │── has many ──────── TopicConnectionRef
│  politicalContext│                         │
│                  │                         └── references ── Topic (target)
└────────┬─────────┘
         │
         │── has optional ── PoliticalContext
                                │
                                ├── VoteReference ── fetches ── ODA Afstemning
                                ├── PoliticianRef ── fetches ── ODA Aktør
                                └── CaseReference ── fetches ── ODA Sag

┌──────────────────┐
│   Politician     │ (runtime entity, fetched from ODA API)
│   id (PK)        │
│   party          │── belongs to ── Party
│   votingHistory  │── fetched from ── ODA Stemme
│   speeches       │── fetched from ── ODA Tale
└──────────────────┘

┌──────────────────┐
│     Party        │ (static reference data)
│   letter (PK)    │
│   name           │
│   color          │
└──────────────────┘
```

## Data Flow

```text
Build Time / Manual:
  DST StatBank API ──(download + process)──► content/topics/*/data/*.json
  Topic narratives ──(author writes)──────► content/topics/*/index.mdx
  Topic metadata ──(author configures)────► content/topics/*/meta.json

Runtime (Server Functions):
  ODA API ──(fetch + cache)──► Politician profiles, voting records, speeches
  DST API ──(fetch + cache)──► Latest quarterly data updates (optional)

Client:
  Route loader ──(reads content files + fetches ODA data)──► Page component
  Page component ──(passes data)──► Visualization components
  Visualization ──(renders)──► Accessible SVG charts
```
