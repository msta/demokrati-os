import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Mock the schemas module so fetchODA's validation and parsing works
vi.mock('~/lib/data/schemas', () => ({
  odaRequestSchema: {
    parse: (input: unknown) => input,
  },
  odaPoliticianSchema: {
    parse: (input: unknown) => input,
  },
  odaVoteRecordSchema: {
    parse: (input: unknown) => input,
  },
  odaVoteEventSchema: {
    parse: (input: unknown) => input,
  },
  VOTE_TYPES: {
    1: 'for' as const,
    2: 'imod' as const,
    3: 'fraværende' as const,
  },
}))

let getPoliticians: typeof import('~/lib/data/oda-client').getPoliticians
let getVotingHistory: typeof import('~/lib/data/oda-client').getVotingHistory
let getAllParties: typeof import('~/lib/data/oda-client').getAllParties
let getVoteEvent: typeof import('~/lib/data/oda-client').getVoteEvent

const mockFetch = vi.fn()

beforeEach(async () => {
  vi.resetModules()
  vi.stubGlobal('fetch', mockFetch)
  mockFetch.mockReset()

  const mod = await import('~/lib/data/oda-client')
  getPoliticians = mod.getPoliticians
  getVotingHistory = mod.getVotingHistory
  getAllParties = mod.getAllParties
  getVoteEvent = mod.getVoteEvent
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function makePoliticianResponse(politicians: Array<{
  id: number
  fornavn: string
  efternavn: string
  gruppenavnkort: string | null
  biession?: string | null
  typeid?: number
}>) {
  return {
    value: politicians.map((p) => ({
      id: p.id,
      fornavn: p.fornavn,
      efternavn: p.efternavn,
      gruppenavnkort: p.gruppenavnkort,
      biession: p.biession ?? null,
      typeid: p.typeid ?? 5,
    })),
  }
}

function makeVoteRecordResponse(records: Array<{
  id: number
  aktørid: number
  afstemningid: number
  typeid: number
  opdateringsdato: string
}>) {
  return { value: records }
}

describe('ODA Client', () => {
  describe('getPoliticians', () => {
    it('returns PoliticianSummary[] with correct shape', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () =>
          makePoliticianResponse([
            { id: 1, fornavn: 'Mette', efternavn: 'Frederiksen', gruppenavnkort: 'A' },
            { id: 2, fornavn: 'Jakob', efternavn: 'Ellemann-Jensen', gruppenavnkort: 'V' },
          ]),
      })

      const result = await getPoliticians()

      expect(result).toBeInstanceOf(Array)
      expect(result).toHaveLength(2)

      expect(result[0]).toEqual({
        id: 1,
        name: 'Mette Frederiksen',
        party: expect.objectContaining({
          letter: 'A',
          name: 'Socialdemokratiet',
          color: '#E4002B',
        }),
        photoUrl: undefined,
      })

      expect(result[1].name).toBe('Jakob Ellemann-Jensen')
      expect(result[1].party.letter).toBe('V')
    })

    it('resolves unknown party letters to fallback', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () =>
          makePoliticianResponse([
            { id: 99, fornavn: 'Test', efternavn: 'Person', gruppenavnkort: 'ZZ' },
          ]),
      })

      const result = await getPoliticians()

      expect(result[0].party.letter).toBe('ZZ')
      expect(result[0].party.color).toBe('#999999')
    })

    it('handles null party gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () =>
          makePoliticianResponse([
            { id: 50, fornavn: 'Ukendt', efternavn: 'Politiker', gruppenavnkort: null },
          ]),
      })

      const result = await getPoliticians()

      expect(result[0].party.letter).toBe('?')
      expect(result[0].party.name).toBe('Ukendt')
    })
  })

  describe('getVotingHistory', () => {
    it('returns VoteRecord[] for a given politician', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () =>
          makeVoteRecordResponse([
            {
              id: 100,
              aktørid: 1,
              afstemningid: 500,
              typeid: 1,
              opdateringsdato: '2024-01-15',
            },
            {
              id: 101,
              aktørid: 1,
              afstemningid: 501,
              typeid: 2,
              opdateringsdato: '2024-01-16',
            },
          ]),
      })

      const result = await getVotingHistory(1)

      expect(result).toHaveLength(2)
      expect(result[0]).toEqual(
        expect.objectContaining({
          afstemningId: 500,
          date: '2024-01-15',
          vote: 'for',
        }),
      )
      expect(result[1].vote).toBe('imod')
    })

    it('respects the limit option', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => makeVoteRecordResponse([]),
      })

      await getVotingHistory(1, { limit: 10 })

      const calledUrl = mockFetch.mock.calls[0][0] as string
      // URLSearchParams encodes $ as %24
      expect(calledUrl).toContain('top=10')
    })

    it('applies since filter when provided', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => makeVoteRecordResponse([]),
      })

      await getVotingHistory(1, { since: '2024-01-01' })

      const calledUrl = mockFetch.mock.calls[0][0] as string
      expect(calledUrl).toContain('opdateringsdato+gt+2024-01-01')
    })
  })

  describe('timeout handling', () => {
    it('throws a timeout error when request exceeds 5 seconds', async () => {
      mockFetch.mockImplementationOnce((_url: string, init?: RequestInit) => {
        // Simulate the AbortController aborting
        return new Promise((_resolve, reject) => {
          const signal = init?.signal
          if (signal) {
            signal.addEventListener('abort', () => {
              const abortError = new Error('The operation was aborted')
              abortError.name = 'AbortError'
              reject(abortError)
            })
          }
          // Trigger abort via the controller (simulated by manually aborting)
          // The real code sets a 5s timeout — we trigger the abort signal immediately
          if (signal && 'reason' in signal) {
            const abortError = new Error('The operation was aborted')
            abortError.name = 'AbortError'
            reject(abortError)
          }
        })
      })

      // The internal AbortController timeout in the real code is 5s.
      // We simulate that by making fetch reject with AbortError.
      mockFetch.mockReset()
      mockFetch.mockImplementationOnce(() => {
        const abortError = new Error('The operation was aborted')
        abortError.name = 'AbortError'
        return Promise.reject(abortError)
      })

      await expect(getPoliticians()).rejects.toThrow('ODA API timeout (>5s)')
    })
  })

  describe('getAllParties', () => {
    it('returns an array of all known Danish parties', () => {
      const parties = getAllParties()

      expect(parties).toBeInstanceOf(Array)
      expect(parties.length).toBeGreaterThanOrEqual(10)

      // Check that all parties have required properties
      for (const party of parties) {
        expect(party).toHaveProperty('letter')
        expect(party).toHaveProperty('name')
        expect(party).toHaveProperty('color')
        expect(party).toHaveProperty('shortName')
      }
    })

    it('includes Socialdemokratiet as party A', () => {
      const parties = getAllParties()
      const partyA = parties.find((p) => p.letter === 'A')

      expect(partyA).toBeDefined()
      expect(partyA!.name).toBe('Socialdemokratiet')
      expect(partyA!.color).toBe('#E4002B')
      expect(partyA!.shortName).toBe('S')
    })

    it('includes Venstre as party V', () => {
      const parties = getAllParties()
      const partyV = parties.find((p) => p.letter === 'V')

      expect(partyV).toBeDefined()
      expect(partyV!.name).toBe('Venstre')
      expect(partyV!.color).toBe('#004B87')
    })
  })

  describe('error handling', () => {
    it('throws on non-ok HTTP response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      })

      await expect(getPoliticians()).rejects.toThrow('ODA API error: 404 Not Found')
    })
  })
})
