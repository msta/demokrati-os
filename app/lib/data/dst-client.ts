import type {
  DSTRequest,
  PopulationDataPoint,
  TimeSeriesDataPoint,
  WorkforceDataPoint,
} from './schemas'
import { dstRequestSchema } from './schemas'

const DST_BASE_URL = 'https://api.statbank.dk/v1'

interface DSTTableInfo {
  id: string
  text: string
  variables: Array<{
    id: string
    text: string
    values: Array<{ id: string; text: string }>
  }>
}

const cache = new Map<string, { data: unknown; timestamp: number }>()
const CACHE_TTL = 24 * 60 * 60 * 1000 // 24 hours

function getCached<T>(key: string): T | null {
  const entry = cache.get(key)
  if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
    return entry.data as T
  }
  cache.delete(key)
  return null
}

function setCache(key: string, data: unknown) {
  cache.set(key, { data, timestamp: Date.now() })
}

async function fetchDST(tableId: string, variables: DSTRequest['variables']): Promise<unknown> {
  const cacheKey = `dst:${tableId}:${JSON.stringify(variables)}`
  const cached = getCached<unknown>(cacheKey)
  if (cached) return cached

  const validated = dstRequestSchema.parse({ tableId, variables })

  const response = await fetch(`${DST_BASE_URL}/data/${validated.tableId}/JSONSTAT`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      table: validated.tableId,
      format: 'JSONSTAT',
      variables: validated.variables,
    }),
  })

  if (!response.ok) {
    if (response.status === 429) {
      // Rate limited — retry once after delay
      await new Promise((r) => setTimeout(r, 2000))
      return fetchDST(tableId, variables)
    }
    throw new Error(`DST API error: ${response.status} ${response.statusText}`)
  }

  const data = await response.json()
  setCache(cacheKey, data)
  return data
}

function parseJsonStat(jsonstat: Record<string, unknown>): Record<string, unknown>[] {
  // JSON-stat format: { dataset: { dimension, value, ... } }
  // Simple parser for common DST response shapes
  const dataset = (jsonstat as Record<string, Record<string, unknown>>).dataset || jsonstat
  const dimensions = dataset.dimension as Record<string, { category: { index: Record<string, number>; label: Record<string, string> } }>
  const values = dataset.value as number[]
  const size = dataset.size as number[]

  if (!dimensions || !values || !size) {
    return []
  }

  const dimKeys = Object.keys(dimensions)
  const dimCategories = dimKeys.map((key) => {
    const cat = dimensions[key].category
    const indices = Object.entries(cat.index).sort((a, b) => a[1] - b[1])
    return indices.map(([id]) => ({ id, label: cat.label[id] || id }))
  })

  const results: Record<string, unknown>[] = []
  const totalCombinations = values.length

  for (let i = 0; i < totalCombinations; i++) {
    let idx = i
    const entry: Record<string, unknown> = { value: values[i] }

    for (let d = dimKeys.length - 1; d >= 0; d--) {
      const catSize = dimCategories[d].length
      const catIdx = idx % catSize
      idx = Math.floor(idx / catSize)
      entry[dimKeys[d]] = dimCategories[d][catIdx].id
      entry[`${dimKeys[d]}_label`] = dimCategories[d][catIdx].label
    }

    results.push(entry)
  }

  return results
}

export async function getPopulationByAge(years: number[]): Promise<PopulationDataPoint[]> {
  const data = await fetchDST('FOLK1A', [
    { code: 'TID', values: years.map((y) => `${y}K1`) },
    { code: 'ALDER', values: ['*'] },
    { code: 'KØN', values: ['1', '2'] },
  ])

  const rows = parseJsonStat(data as Record<string, unknown>)

  const grouped = new Map<string, PopulationDataPoint>()
  for (const row of rows) {
    const year = Number.parseInt((row.TID as string).replace('K1', ''))
    const ageGroup = row.ALDER_label as string
    const key = `${year}-${ageGroup}`
    const existing = grouped.get(key) || { year, ageGroup, male: 0, female: 0 }

    if (row.KØN === '1') existing.male = row.value as number
    else if (row.KØN === '2') existing.female = row.value as number

    grouped.set(key, existing)
  }

  return Array.from(grouped.values()).sort((a, b) => a.year - b.year)
}

export async function getTimeSeries(
  tableId: string,
  variables: DSTRequest['variables'],
): Promise<TimeSeriesDataPoint[]> {
  const data = await fetchDST(tableId, variables)
  const rows = parseJsonStat(data as Record<string, unknown>)

  return rows.map((row) => ({
    year: Number.parseInt(((row.TID as string) || '').replace(/K\d$/, '')),
    quarter: (row.TID as string)?.match(/K(\d)$/)?.[1]
      ? Number.parseInt((row.TID as string).match(/K(\d)$/)![1])
      : undefined,
    value: row.value as number,
    label: (row.TID_label as string) || '',
    unit: '',
    category: row.KATEGORI_label as string | undefined,
  }))
}

export async function getWorkforceData(years: number[]): Promise<WorkforceDataPoint[]> {
  const data = await fetchDST('AKU100', [
    { code: 'TID', values: years.map((y) => `${y}K1`) },
    { code: 'SOCSTIL', values: ['*'] },
  ])

  const rows = parseJsonStat(data as Record<string, unknown>)

  const byYear = new Map<number, WorkforceDataPoint>()
  for (const row of rows) {
    const year = Number.parseInt((row.TID as string).replace('K1', ''))
    const existing = byYear.get(year) || {
      year,
      employed: 0,
      unemployed: 0,
      retired: 0,
      students: 0,
      other: 0,
      total: 0,
    }

    const status = (row.SOCSTIL as string).toLowerCase()
    const value = row.value as number

    if (status.includes('beskæftiget') || status.includes('employ')) {
      existing.employed += value
    } else if (status.includes('arbejdsløs') || status.includes('unemploy') || status.includes('ledig')) {
      existing.unemployed += value
    } else if (status.includes('pension') || status.includes('efterløn') || status.includes('retir')) {
      existing.retired += value
    } else if (status.includes('studer') || status.includes('student') || status.includes('uddann')) {
      existing.students += value
    } else {
      existing.other += value
    }

    existing.total += value
    byYear.set(year, existing)
  }

  return Array.from(byYear.values()).sort((a, b) => a.year - b.year)
}

export async function getTableInfo(tableId: string): Promise<DSTTableInfo> {
  const cacheKey = `dst:info:${tableId}`
  const cached = getCached<DSTTableInfo>(cacheKey)
  if (cached) return cached

  const response = await fetch(`${DST_BASE_URL}/tableinfo/${tableId}?format=JSON`)
  if (!response.ok) {
    throw new Error(`DST API error: ${response.status}`)
  }

  const data = (await response.json()) as DSTTableInfo
  setCache(cacheKey, data)
  return data
}
