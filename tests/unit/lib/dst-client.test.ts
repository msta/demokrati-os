import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Mock the schemas module so fetchDST's validation works
vi.mock('~/lib/data/schemas', () => ({
  dstRequestSchema: {
    parse: (input: unknown) => input,
  },
}))

// We need a fresh module for each test so the internal cache is reset
let getPopulationByAge: typeof import('~/lib/data/dst-client').getPopulationByAge
let getTimeSeries: typeof import('~/lib/data/dst-client').getTimeSeries
let getWorkforceData: typeof import('~/lib/data/dst-client').getWorkforceData
let getTableInfo: typeof import('~/lib/data/dst-client').getTableInfo

const mockFetch = vi.fn()

beforeEach(async () => {
  vi.resetModules()
  vi.stubGlobal('fetch', mockFetch)
  mockFetch.mockReset()

  const mod = await import('~/lib/data/dst-client')
  getPopulationByAge = mod.getPopulationByAge
  getTimeSeries = mod.getTimeSeries
  getWorkforceData = mod.getWorkforceData
  getTableInfo = mod.getTableInfo
})

afterEach(() => {
  vi.unstubAllGlobals()
})

// Helper to build a minimal JSON-stat response for population data
function makePopulationJsonStat() {
  return {
    dataset: {
      dimension: {
        TID: {
          category: {
            index: { '2023K1': 0 },
            label: { '2023K1': '2023K1' },
          },
        },
        ALDER: {
          category: {
            index: { '20-24': 0 },
            label: { '20-24': '20-24 år' },
          },
        },
        KØN: {
          category: {
            index: { '1': 0, '2': 1 },
            label: { '1': 'Mænd', '2': 'Kvinder' },
          },
        },
      },
      value: [150000, 145000],
      size: [1, 1, 2],
    },
  }
}

describe('DST Client', () => {
  describe('getPopulationByAge', () => {
    it('returns properly shaped PopulationDataPoint array', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => makePopulationJsonStat(),
      })

      const result = await getPopulationByAge([2023])

      expect(result).toBeInstanceOf(Array)
      expect(result.length).toBeGreaterThan(0)

      const point = result[0]
      expect(point).toHaveProperty('year', 2023)
      expect(point).toHaveProperty('ageGroup', '20-24 år')
      expect(point).toHaveProperty('male', 150000)
      expect(point).toHaveProperty('female', 145000)
    })

    it('sends POST request to correct DST API endpoint', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => makePopulationJsonStat(),
      })

      await getPopulationByAge([2023])

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.statbank.dk/v1/data/FOLK1A/JSONSTAT',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        }),
      )
    })

    it('sorts results by year ascending', async () => {
      const jsonStat = {
        dataset: {
          dimension: {
            TID: {
              category: {
                index: { '2023K1': 0, '2022K1': 1 },
                label: { '2023K1': '2023K1', '2022K1': '2022K1' },
              },
            },
            ALDER: {
              category: {
                index: { '20-24': 0 },
                label: { '20-24': '20-24 år' },
              },
            },
            KØN: {
              category: {
                index: { '1': 0, '2': 1 },
                label: { '1': 'Mænd', '2': 'Kvinder' },
              },
            },
          },
          value: [100, 110, 90, 95],
          size: [2, 1, 2],
        },
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => jsonStat,
      })

      const result = await getPopulationByAge([2022, 2023])

      expect(result[0].year).toBeLessThanOrEqual(result[result.length - 1].year)
    })
  })

  describe('error handling', () => {
    it('throws on 400 Bad Request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
      })

      await expect(getTableInfo('INVALID')).rejects.toThrow('DST API error: 400')
    })

    it('throws on 500 Internal Server Error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      })

      await expect(getTableInfo('FOLK1A')).rejects.toThrow('DST API error: 500')
    })

    it('retries once on 429 rate limit then succeeds', async () => {
      // First call returns 429, second call succeeds
      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 429,
          statusText: 'Too Many Requests',
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => makePopulationJsonStat(),
        })

      const result = await getPopulationByAge([2023])

      expect(mockFetch).toHaveBeenCalledTimes(2)
      expect(result.length).toBeGreaterThan(0)
    })
  })

  describe('caching behavior', () => {
    it('returns cached data on second call without hitting fetch again', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'FOLK1A',
          text: 'Population',
          variables: [],
        }),
      })

      const first = await getTableInfo('FOLK1A')
      const second = await getTableInfo('FOLK1A')

      expect(mockFetch).toHaveBeenCalledTimes(1)
      expect(second).toEqual(first)
    })
  })

  describe('getTableInfo', () => {
    it('fetches table info with correct URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          id: 'FOLK1A',
          text: 'Population by age',
          variables: [
            {
              id: 'TID',
              text: 'Time',
              values: [{ id: '2023K1', text: '2023K1' }],
            },
          ],
        }),
      })

      const info = await getTableInfo('FOLK1A')

      expect(info.id).toBe('FOLK1A')
      expect(info.text).toBe('Population by age')
      expect(info.variables).toBeInstanceOf(Array)
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.statbank.dk/v1/tableinfo/FOLK1A?format=JSON',
      )
    })
  })
})
