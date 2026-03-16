import { z } from 'zod'

// ============================================================================
// T011: Core TypeScript interfaces
// ============================================================================

export interface Topic {
  slug: string
  title: string
  subtitle: string
  heroImage?: string
  publishedAt: string
  updatedAt: string
  status: 'draft' | 'published'
  priority: number
  tags: string[]
  connections: TopicConnectionRef[]
  visualizations: VisualizationConfig[]
  dataSources: DataSourceRef[]
  politicalContext?: PoliticalContext
}

export type VisualizationType =
  | 'population-pyramid'
  | 'trend-line'
  | 'stacked-area'
  | 'grouped-bar'
  | 'denmark-map'
  | 'voting-record'
  | 'timeline'
  | 'comparison'

export interface VisualizationConfig {
  id: string
  type: VisualizationType
  title: string
  description: string
  dataFile: string
  interpretiveGuidance: string
  commonMisconceptions?: string[]
  accessibilityLabel: string
  sources: DataSourceRef[]
  config: Record<string, unknown>
}

export type DataProvider = 'dst' | 'folketinget' | 'other'

export interface DataSourceRef {
  id: string
  provider: DataProvider
  name: string
  url: string
  tableId?: string
  retrievedAt: string
  license: string
  citation: string
}

export interface TopicConnectionRef {
  targetSlug: string
  relationship: string
  strength: 'strong' | 'moderate' | 'emerging'
  supportingData?: string
  bidirectional: boolean
}

export interface PoliticalContext {
  relevantVotes: VoteReference[]
  keyPoliticians: PoliticianRef[]
  relatedCases: CaseReference[]
}

export interface VoteReference {
  afstemningId: number
  title: string
  date: string
  result: 'vedtaget' | 'forkastet'
  topicRelevance: string
}

export interface PoliticianRef {
  aktørId: number
  name: string
  party: string
  role: string
}

export interface CaseReference {
  sagId: number
  title: string
  type: string
  status: string
}

// ============================================================================
// T012: Data point interfaces
// ============================================================================

export interface PopulationDataPoint {
  year: number
  ageGroup: string
  male: number
  female: number
}

export interface TimeSeriesDataPoint {
  year: number
  quarter?: number
  value: number
  label: string
  unit: string
  category?: string
}

export interface WorkforceDataPoint {
  year: number
  employed: number
  unemployed: number
  retired: number
  students: number
  other: number
  total: number
}

// ============================================================================
// T013: Runtime interfaces (fetched from ODA API)
// ============================================================================

export interface Party {
  letter: string
  name: string
  color: string
  shortName: string
}

export interface Politician {
  id: number
  name: string
  firstName: string
  lastName: string
  party: Party
  photoUrl?: string
  currentRole?: string
  votingHistory: VoteRecord[]
  speeches: SpeechRecord[]
}

export interface VoteRecord {
  afstemningId: number
  date: string
  title: string
  vote: 'for' | 'imod' | 'fraværende'
  caseTitle: string
}

export interface SpeechRecord {
  taleId: number
  date: string
  meetingTitle: string
  excerpt?: string
}

// ============================================================================
// T014: Route loader data interfaces
// ============================================================================

export interface TopicSummary {
  slug: string
  title: string
  subtitle: string
  heroImage?: string
  tags: string[]
  updatedAt: string
  visualizationCount: number
}

export interface IndexLoaderData {
  featuredTopics: TopicSummary[]
  allTopics: TopicSummary[]
}

export interface TopicsLoaderData {
  topics: TopicSummary[]
  tags: string[]
}

export interface Breadcrumb {
  label: string
  to: string
}

export interface EnrichedVoteRecord extends VoteReference {
  voteBreakdown: {
    for: number
    imod: number
    fraværende: number
  }
}

export interface EnrichedPolitician extends PoliticianRef {
  photoUrl?: string
  recentVotes: VoteRecord[]
}

export interface TopicLoaderData {
  topic: Topic
  content: string
  visualizationData: Record<string, unknown[]>
  politicalContext?: {
    votes: EnrichedVoteRecord[]
    keyPoliticians: EnrichedPolitician[]
    relatedCases: CaseReference[]
  }
  relatedTopics: TopicSummary[]
  breadcrumbs: Breadcrumb[]
}

export interface PoliticianSummary {
  id: number
  name: string
  party: Party
  role?: string
  photoUrl?: string
}

export interface PoliticiansLoaderData {
  politicians: PoliticianSummary[]
  parties: Party[]
}

export interface TopicRelevance {
  topicSlug: string
  topicTitle: string
  relevantVoteCount: number
  position: string
}

export interface PoliticianLoaderData {
  politician: Politician
  votingHistory: VoteRecord[]
  speeches: SpeechRecord[]
  topicRelevance: TopicRelevance[]
  breadcrumbs: Breadcrumb[]
}

// ============================================================================
// T015: Zod validation schemas
// ============================================================================

export const dstVariableSchema = z.object({
  code: z.string(),
  values: z.array(z.string()),
})

export const dstRequestSchema = z.object({
  tableId: z.string().min(1).max(20),
  variables: z.array(dstVariableSchema),
})

export type DSTRequest = z.infer<typeof dstRequestSchema>

export const odaRequestSchema = z.object({
  entity: z.enum(['Afstemning', 'Stemme', 'Aktør', 'Sag', 'Tale', 'Møde']),
  filter: z.string().optional(),
  orderby: z.string().optional(),
  top: z.number().min(1).max(200).optional(),
  skip: z.number().min(0).optional(),
  expand: z.string().optional(),
})

export type ODARequest = z.infer<typeof odaRequestSchema>

// ODA API response shapes
export const odaVoteEventSchema = z.object({
  id: z.number(),
  nummer: z.number(),
  konklusion: z.string(),
  vedtaget: z.boolean(),
  kommentar: z.string().nullable(),
  dato: z.string(),
  sagstrinid: z.number(),
})

export const odaVoteRecordSchema = z.object({
  id: z.number(),
  aktørid: z.number(),
  afstemningid: z.number(),
  typeid: z.number(),
  opdateringsdato: z.string(),
})

export const odaPoliticianSchema = z.object({
  id: z.number(),
  fornavn: z.string(),
  efternavn: z.string(),
  biession: z.string().nullable().optional(),
  typeid: z.number(),
  gruppenavnkort: z.string().nullable().optional(),
})

export const VOTE_TYPES: Record<number, VoteRecord['vote']> = {
  1: 'for',
  2: 'imod',
  3: 'fraværende',
}
