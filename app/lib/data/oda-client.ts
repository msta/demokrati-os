import type {
  CaseReference,
  ODARequest,
  Party,
  Politician,
  PoliticianSummary,
  SpeechRecord,
  VoteRecord,
} from './schemas'
import {
  VOTE_TYPES,
  odaPoliticianSchema,
  odaRequestSchema,
  odaVoteEventSchema,
  odaVoteRecordSchema,
} from './schemas'

const ODA_BASE_URL = 'https://oda.ft.dk/api'

const cache = new Map<string, { data: unknown; timestamp: number }>()
const CACHE_TTL = 60 * 60 * 1000 // 1 hour
const SPEECH_CACHE_TTL = 6 * 60 * 60 * 1000 // 6 hours

function getCached<T>(key: string, ttl = CACHE_TTL): T | null {
  const entry = cache.get(key)
  if (entry && Date.now() - entry.timestamp < ttl) {
    return entry.data as T
  }
  cache.delete(key)
  return null
}

function setCache(key: string, data: unknown) {
  cache.set(key, { data, timestamp: Date.now() })
}

async function fetchODA(request: ODARequest): Promise<{ value: unknown[] }> {
  const validated = odaRequestSchema.parse(request)

  const params = new URLSearchParams()
  if (validated.filter) params.set('$filter', validated.filter)
  if (validated.orderby) params.set('$orderby', validated.orderby)
  if (validated.top) params.set('$top', String(validated.top))
  if (validated.skip) params.set('$skip', String(validated.skip))
  if (validated.expand) params.set('$expand', validated.expand)

  const url = `${ODA_BASE_URL}/${validated.entity}?${params.toString()}`
  const cacheKey = `oda:${url}`
  const cached = getCached<{ value: unknown[] }>(cacheKey)
  if (cached) return cached

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 5000)

  try {
    const response = await fetch(url, { signal: controller.signal })
    clearTimeout(timeout)

    if (!response.ok) {
      throw new Error(`ODA API error: ${response.status} ${response.statusText}`)
    }

    const data = (await response.json()) as { value: unknown[] }
    setCache(cacheKey, data)
    return data
  } catch (error) {
    clearTimeout(timeout)
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('ODA API timeout (>5s)')
    }
    throw error
  }
}

// Parties reference — used to enrich politician data
const PARTIES: Record<string, Party> = {
  A: { letter: 'A', name: 'Socialdemokratiet', color: '#E4002B', shortName: 'S' },
  B: { letter: 'B', name: 'Radikale Venstre', color: '#E07700', shortName: 'RV' },
  C: { letter: 'C', name: 'Det Konservative Folkeparti', color: '#00583C', shortName: 'KF' },
  F: { letter: 'F', name: 'SF – Socialistisk Folkeparti', color: '#D71920', shortName: 'SF' },
  I: { letter: 'I', name: 'Liberal Alliance', color: '#00A99D', shortName: 'LA' },
  O: { letter: 'O', name: 'Dansk Folkeparti', color: '#005078', shortName: 'DF' },
  V: { letter: 'V', name: 'Venstre', color: '#004B87', shortName: 'V' },
  Ø: { letter: 'Ø', name: 'Enhedslisten', color: '#E6801A', shortName: 'EL' },
  Å: { letter: 'Å', name: 'Alternativet', color: '#2B8738', shortName: 'ALT' },
  M: { letter: 'M', name: 'Moderaterne', color: '#733280', shortName: 'M' },
  D: { letter: 'D', name: 'Nye Borgerlige', color: '#004450', shortName: 'NB' },
  Æ: { letter: 'Æ', name: 'Danmarksdemokraterne', color: '#0F854B', shortName: 'DD' },
}

function resolveParty(partyLetter: string | null | undefined): Party {
  if (!partyLetter) return { letter: '?', name: 'Ukendt', color: '#999999', shortName: '?' }
  const upper = partyLetter.toUpperCase()
  return PARTIES[upper] || { letter: partyLetter, name: partyLetter, color: '#999999', shortName: partyLetter }
}

export function getAllParties(): Party[] {
  return Object.values(PARTIES)
}

export async function getPoliticians(): Promise<PoliticianSummary[]> {
  const data = await fetchODA({
    entity: 'Aktør',
    filter: 'typeid eq 5',
    top: 200,
  })

  return data.value.map((raw) => {
    const p = odaPoliticianSchema.parse(raw)
    return {
      id: p.id,
      name: `${p.fornavn} ${p.efternavn}`,
      party: resolveParty(p.gruppenavnkort),
      photoUrl: p.biession || undefined,
    }
  })
}

export async function getPolitician(aktørId: number): Promise<Politician> {
  const data = await fetchODA({
    entity: 'Aktør',
    filter: `id eq ${aktørId}`,
    top: 1,
  })

  if (!data.value.length) {
    throw new Error(`Politician not found: ${aktørId}`)
  }

  const raw = odaPoliticianSchema.parse(data.value[0])
  const [votingHistory, speeches] = await Promise.all([
    getVotingHistory(aktørId),
    getSpeeches(aktørId),
  ])

  return {
    id: raw.id,
    name: `${raw.fornavn} ${raw.efternavn}`,
    firstName: raw.fornavn,
    lastName: raw.efternavn,
    party: resolveParty(raw.gruppenavnkort),
    photoUrl: raw.biession || undefined,
    votingHistory,
    speeches,
  }
}

export async function getVotingHistory(
  aktørId: number,
  options?: { limit?: number; since?: string },
): Promise<VoteRecord[]> {
  let filter = `aktørid eq ${aktørId}`
  if (options?.since) {
    filter += ` and opdateringsdato gt ${options.since}`
  }

  const data = await fetchODA({
    entity: 'Stemme',
    filter,
    orderby: 'opdateringsdato desc',
    top: options?.limit || 50,
  })

  return data.value.map((raw) => {
    const vote = odaVoteRecordSchema.parse(raw)
    return {
      afstemningId: vote.afstemningid,
      date: vote.opdateringsdato,
      title: '',
      vote: VOTE_TYPES[vote.typeid] || 'fraværende',
      caseTitle: '',
    }
  })
}

export async function getVoteEvent(afstemningId: number) {
  const [eventData, votesData] = await Promise.all([
    fetchODA({
      entity: 'Afstemning',
      filter: `id eq ${afstemningId}`,
      top: 1,
    }),
    fetchODA({
      entity: 'Stemme',
      filter: `afstemningid eq ${afstemningId}`,
      top: 200,
    }),
  ])

  const event = eventData.value.length
    ? odaVoteEventSchema.parse(eventData.value[0])
    : null

  const votes = votesData.value.map((raw) => odaVoteRecordSchema.parse(raw))

  return { event, votes }
}

export async function getSpeeches(aktørId: number, limit = 10): Promise<SpeechRecord[]> {
  const cacheKey = `oda:speeches:${aktørId}:${limit}`
  const cached = getCached<SpeechRecord[]>(cacheKey, SPEECH_CACHE_TTL)
  if (cached) return cached

  const data = await fetchODA({
    entity: 'Tale',
    filter: `tpierson eq ${aktørId}`,
    orderby: 'starttid desc',
    top: limit,
  })

  const speeches: SpeechRecord[] = data.value.map((raw: unknown) => {
    const r = raw as Record<string, unknown>
    return {
      taleId: r.id as number,
      date: (r.starttid as string) || '',
      meetingTitle: (r.mødeid as string) || '',
      excerpt: ((r.tekst as string) || '').substring(0, 200) || undefined,
    }
  })

  setCache(cacheKey, speeches)
  return speeches
}

export async function searchCases(query: string, limit = 20): Promise<CaseReference[]> {
  const data = await fetchODA({
    entity: 'Sag',
    filter: `contains(titel,'${query}')`,
    orderby: 'opdateringsdato desc',
    top: limit,
  })

  return data.value.map((raw: unknown) => {
    const r = raw as Record<string, unknown>
    return {
      sagId: r.id as number,
      title: (r.titel as string) || '',
      type: (r.typeid as string) || '',
      status: (r.statusid as string) || '',
    }
  })
}
