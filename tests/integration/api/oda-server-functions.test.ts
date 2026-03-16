import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mock the schemas module so fetchODA's validation and parsing works
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Module-scoped bindings — re-imported before each test
// ---------------------------------------------------------------------------

let getPoliticians: typeof import('~/lib/data/oda-client').getPoliticians
let getVotingHistory: typeof import('~/lib/data/oda-client').getVotingHistory
let getVoteEvent: typeof import('~/lib/data/oda-client').getVoteEvent

const mockFetch = vi.fn()

beforeEach(async () => {
  vi.resetModules()
  vi.stubGlobal('fetch', mockFetch)
  mockFetch.mockReset()

  const mod = await import('~/lib/data/oda-client')
  getPoliticians = mod.getPoliticians
  getVotingHistory = mod.getVotingHistory
  getVoteEvent = mod.getVoteEvent
})

afterEach(() => {
  vi.unstubAllGlobals()
})

// ---------------------------------------------------------------------------
// Helpers — build mock ODA API responses
// ---------------------------------------------------------------------------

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

function makeVoteEventResponse(event: {
  id: number
  nummer: number
  konklusion: string
  vedtaget: boolean
  kommentar: string | null
  dato: string
  sagstrinid: number
}) {
  return { value: [event] }
}

function mockOkResponse(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  }
}

// ---------------------------------------------------------------------------
// Tests — US2: Political Accountability server functions
// ---------------------------------------------------------------------------

describe('ODA Server Functions (US2: Political Accountability)', () => {
  describe('getPoliticians', () => {
    it('returns parsed politician summaries with correct shape', async () => {
      mockFetch.mockResolvedValueOnce(
        mockOkResponse(
          makePoliticianResponse([
            { id: 1, fornavn: 'Mette', efternavn: 'Frederiksen', gruppenavnkort: 'A' },
            { id: 2, fornavn: 'Jakob', efternavn: 'Ellemann-Jensen', gruppenavnkort: 'V' },
            { id: 3, fornavn: 'Pia', efternavn: 'Olsen Dyhr', gruppenavnkort: 'F' },
          ]),
        ),
      )

      const result = await getPoliticians()

      expect(result).toBeInstanceOf(Array)
      expect(result).toHaveLength(3)

      // Verify first politician shape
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

      // Verify remaining politician names and party letters
      expect(result[1].name).toBe('Jakob Ellemann-Jensen')
      expect(result[1].party.letter).toBe('V')
      expect(result[2].name).toBe('Pia Olsen Dyhr')
      expect(result[2].party.letter).toBe('F')
    })
  })

  describe('getVotingHistory', () => {
    it('returns vote records with correct types (for/imod/fraværende)', async () => {
      mockFetch.mockResolvedValueOnce(
        mockOkResponse(
          makeVoteRecordResponse([
            {
              id: 200,
              aktørid: 1,
              afstemningid: 600,
              typeid: 1,
              opdateringsdato: '2024-03-10',
            },
            {
              id: 201,
              aktørid: 1,
              afstemningid: 601,
              typeid: 2,
              opdateringsdato: '2024-03-12',
            },
            {
              id: 202,
              aktørid: 1,
              afstemningid: 602,
              typeid: 3,
              opdateringsdato: '2024-03-14',
            },
          ]),
        ),
      )

      const result = await getVotingHistory(1)

      expect(result).toHaveLength(3)

      expect(result[0]).toEqual(
        expect.objectContaining({
          afstemningId: 600,
          date: '2024-03-10',
          vote: 'for',
        }),
      )
      expect(result[1]).toEqual(
        expect.objectContaining({
          afstemningId: 601,
          date: '2024-03-12',
          vote: 'imod',
        }),
      )
      expect(result[2]).toEqual(
        expect.objectContaining({
          afstemningId: 602,
          date: '2024-03-14',
          vote: 'fraværende',
        }),
      )
    })
  })

  describe('getVoteEvent', () => {
    it('returns event details with vote breakdown', async () => {
      // getVoteEvent makes two parallel fetchODA calls:
      //   1. Afstemning (the event itself)
      //   2. Stemme (all individual votes for that event)
      mockFetch
        .mockResolvedValueOnce(
          mockOkResponse(
            makeVoteEventResponse({
              id: 700,
              nummer: 42,
              konklusion: 'Vedtaget',
              vedtaget: true,
              kommentar: null,
              dato: '2024-04-01',
              sagstrinid: 9001,
            }),
          ),
        )
        .mockResolvedValueOnce(
          mockOkResponse(
            makeVoteRecordResponse([
              { id: 300, aktørid: 1, afstemningid: 700, typeid: 1, opdateringsdato: '2024-04-01' },
              { id: 301, aktørid: 2, afstemningid: 700, typeid: 1, opdateringsdato: '2024-04-01' },
              { id: 302, aktørid: 3, afstemningid: 700, typeid: 2, opdateringsdato: '2024-04-01' },
              { id: 303, aktørid: 4, afstemningid: 700, typeid: 3, opdateringsdato: '2024-04-01' },
            ]),
          ),
        )

      const result = await getVoteEvent(700)

      // Event should be parsed
      expect(result.event).toBeDefined()
      expect(result.event!.id).toBe(700)
      expect(result.event!.vedtaget).toBe(true)
      expect(result.event!.konklusion).toBe('Vedtaget')
      expect(result.event!.dato).toBe('2024-04-01')

      // Votes array should contain all individual votes
      expect(result.votes).toHaveLength(4)
      expect(result.votes[0]).toEqual(
        expect.objectContaining({ afstemningid: 700, typeid: 1 }),
      )
      expect(result.votes[2]).toEqual(
        expect.objectContaining({ afstemningid: 700, typeid: 2 }),
      )
    })
  })

  describe('caching', () => {
    it('returns cached data on second call without re-fetching', async () => {
      const responseBody = makePoliticianResponse([
        { id: 10, fornavn: 'Lars', efternavn: 'Løkke', gruppenavnkort: 'M' },
      ])

      mockFetch.mockResolvedValue(mockOkResponse(responseBody))

      // First call — should hit the network
      const first = await getPoliticians()
      expect(first).toHaveLength(1)
      expect(mockFetch).toHaveBeenCalledTimes(1)

      // Second call — should be served from cache
      const second = await getPoliticians()
      expect(second).toHaveLength(1)
      expect(mockFetch).toHaveBeenCalledTimes(1) // no additional fetch
    })
  })

  describe('error handling', () => {
    it('handles ODA API errors gracefully with descriptive message', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      })

      await expect(getPoliticians()).rejects.toThrow('ODA API error: 500 Internal Server Error')
    })

    it('handles 404 not found errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      })

      await expect(getVotingHistory(9999)).rejects.toThrow('ODA API error: 404 Not Found')
    })
  })

  describe('timeout handling', () => {
    it('throws a timeout error when request exceeds 5 seconds', async () => {
      // Simulate AbortError as if the 5s AbortController timeout fired
      mockFetch.mockImplementationOnce(() => {
        const abortError = new Error('The operation was aborted')
        abortError.name = 'AbortError'
        return Promise.reject(abortError)
      })

      await expect(getPoliticians()).rejects.toThrow('ODA API timeout (>5s)')
    })
  })
})
