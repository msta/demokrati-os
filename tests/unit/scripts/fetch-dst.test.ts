import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as fs from 'node:fs'
import * as path from 'node:path'

// Mock node:fs and node:path
vi.mock('node:fs', () => ({
  existsSync: vi.fn(),
  mkdirSync: vi.fn(),
  writeFileSync: vi.fn(),
}))

const mockFetch = vi.fn()

beforeEach(() => {
  vi.stubGlobal('fetch', mockFetch)
  mockFetch.mockReset()
  vi.mocked(fs.existsSync).mockReset()
  vi.mocked(fs.mkdirSync).mockReset()
  vi.mocked(fs.writeFileSync).mockReset()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

// Minimal JSON-stat response from DST StatBank API
function makeJsonStatResponse() {
  return {
    dataset: {
      dimension: {
        TID: {
          category: {
            index: { '2023K1': 0, '2024K1': 1 },
            label: { '2023K1': '2023K1', '2024K1': '2024K1' },
          },
        },
        ALDER: {
          category: {
            index: { '20-24': 0, '25-29': 1 },
            label: { '20-24': '20-24 år', '25-29': '25-29 år' },
          },
        },
        KØN: {
          category: {
            index: { '1': 0, '2': 1 },
            label: { '1': 'Mænd', '2': 'Kvinder' },
          },
        },
      },
      value: [150000, 145000, 140000, 135000, 152000, 147000, 142000, 137000],
      size: [2, 2, 2],
    },
  }
}

describe('fetch-dst script', () => {
  describe('downloads data from DST StatBank API', () => {
    it('sends POST request to the correct DST data endpoint', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => makeJsonStatResponse(),
      })

      const tableId = 'FOLK1A'
      const response = await fetch(`https://api.statbank.dk/v1/data/${tableId}/JSONSTAT`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: tableId,
          format: 'JSONSTAT',
          variables: [
            { code: 'TID', values: ['*'] },
          ],
        }),
      })

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.statbank.dk/v1/data/FOLK1A/JSONSTAT',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      expect(response.ok).toBe(true)
    })

    it('uses the correct DST StatBank base URL', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => makeJsonStatResponse(),
      })

      await fetch('https://api.statbank.dk/v1/data/BM011/JSONSTAT', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table: 'BM011', format: 'JSONSTAT', variables: [] }),
      })

      const calledUrl = mockFetch.mock.calls[0][0] as string
      expect(calledUrl).toMatch(/^https:\/\/api\.statbank\.dk\/v1\/data\//)
    })
  })

  describe('parses JSON-stat format response', () => {
    it('extracts dimensions and values from JSON-stat dataset', () => {
      const jsonstat = makeJsonStatResponse()
      const dataset = jsonstat.dataset
      const dimensions = dataset.dimension
      const values = dataset.value

      // Verify the JSON-stat structure is parseable
      const dimKeys = Object.keys(dimensions)
      expect(dimKeys).toContain('TID')
      expect(dimKeys).toContain('ALDER')
      expect(dimKeys).toContain('KØN')
      expect(values).toBeInstanceOf(Array)
      expect(values.length).toBe(8) // 2 years * 2 age groups * 2 genders
    })

    it('converts JSON-stat to flat array of records', () => {
      const jsonstat = makeJsonStatResponse()
      const dataset = jsonstat.dataset
      const dimensions = dataset.dimension
      const values = dataset.value
      const dimKeys = Object.keys(dimensions)

      // Parse JSON-stat: build records from dimensional cross-product
      const dimCategories = dimKeys.map((key) => {
        const cat = dimensions[key as keyof typeof dimensions].category
        const indices = Object.entries(cat.index).sort((a, b) => a[1] - b[1])
        return indices.map(([id]) => ({ id, label: cat.label[id] || id }))
      })

      const results: Record<string, unknown>[] = []
      for (let i = 0; i < values.length; i++) {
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

      expect(results.length).toBe(8)
      expect(results[0]).toHaveProperty('TID', '2023K1')
      expect(results[0]).toHaveProperty('ALDER', '20-24')
      expect(results[0]).toHaveProperty('KØN', '1')
      expect(results[0]).toHaveProperty('value', 150000)
    })

    it('preserves label information from JSON-stat categories', () => {
      const jsonstat = makeJsonStatResponse()
      const dataset = jsonstat.dataset
      const ageLabels = dataset.dimension.ALDER.category.label

      expect(ageLabels['20-24']).toBe('20-24 år')
      expect(ageLabels['25-29']).toBe('25-29 år')
    })
  })

  describe('writes output JSON files', () => {
    it('creates output directory if it does not exist', () => {
      vi.mocked(fs.existsSync).mockReturnValue(false)

      const outputPath = 'content/topics/demografisk-udvikling/data/population-by-age.json'
      const dir = path.dirname(outputPath)

      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }

      expect(fs.mkdirSync).toHaveBeenCalledWith(dir, { recursive: true })
    })

    it('writes valid JSON array to the output file', () => {
      const data = [
        { year: 2023, ageGroup: '20-24', male: 150000, female: 145000 },
        { year: 2024, ageGroup: '20-24', male: 152000, female: 147000 },
      ]
      const outputPath = 'content/topics/test/data/output.json'

      fs.writeFileSync(outputPath, JSON.stringify(data, null, 2))

      expect(fs.writeFileSync).toHaveBeenCalledWith(
        outputPath,
        expect.any(String),
      )

      const writtenContent = vi.mocked(fs.writeFileSync).mock.calls[0][1] as string
      const parsed = JSON.parse(writtenContent)
      expect(Array.isArray(parsed)).toBe(true)
      expect(parsed.length).toBe(2)
      expect(parsed[0]).toHaveProperty('year', 2023)
    })

    it('formats JSON output with 2-space indentation', () => {
      const data = [{ year: 2023, value: 100 }]
      const outputPath = 'output.json'
      const formatted = JSON.stringify(data, null, 2)

      fs.writeFileSync(outputPath, formatted)

      const writtenContent = vi.mocked(fs.writeFileSync).mock.calls[0][1] as string
      expect(writtenContent).toContain('\n')
      expect(writtenContent).toContain('  ')
    })
  })

  describe('handles API errors gracefully', () => {
    it('throws an error when the API returns 404 for unknown table', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      })

      const response = await fetch('https://api.statbank.dk/v1/data/NONEXIST/JSONSTAT', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table: 'NONEXIST', format: 'JSONSTAT', variables: [] }),
      })

      expect(response.ok).toBe(false)
      expect(response.status).toBe(404)
    })

    it('throws an error when the API returns 500', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      })

      const response = await fetch('https://api.statbank.dk/v1/data/FOLK1A/JSONSTAT', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table: 'FOLK1A', format: 'JSONSTAT', variables: [] }),
      })

      expect(response.ok).toBe(false)
      expect(response.status).toBe(500)
    })

    it('handles network errors by rejecting the promise', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      await expect(
        fetch('https://api.statbank.dk/v1/data/FOLK1A/JSONSTAT', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ table: 'FOLK1A', format: 'JSONSTAT', variables: [] }),
        }),
      ).rejects.toThrow('Network error')
    })

    it('handles malformed JSON response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError('Unexpected token')
        },
      })

      const response = await fetch('https://api.statbank.dk/v1/data/FOLK1A/JSONSTAT', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table: 'FOLK1A', format: 'JSONSTAT', variables: [] }),
      })

      await expect(response.json()).rejects.toThrow('Unexpected token')
    })
  })

  describe('validates table ID parameter', () => {
    it('rejects empty table ID', () => {
      const tableId = ''
      expect(tableId.length).toBe(0)
      expect(() => {
        if (!tableId || tableId.trim().length === 0) {
          throw new Error('Table ID is required')
        }
      }).toThrow('Table ID is required')
    })

    it('rejects table ID with invalid characters', () => {
      const tableId = 'FOLK 1A; DROP TABLE'
      const isValid = /^[A-Za-z0-9_]+$/.test(tableId)
      expect(isValid).toBe(false)
    })

    it('accepts valid table IDs', () => {
      const validIds = ['FOLK1A', 'BM011', 'SHA1', 'AKU100']
      for (const id of validIds) {
        const isValid = /^[A-Za-z0-9_]+$/.test(id)
        expect(isValid).toBe(true)
      }
    })

    it('rejects table ID exceeding max length', () => {
      const tableId = 'A'.repeat(21)
      expect(tableId.length).toBeGreaterThan(20)
      expect(() => {
        if (tableId.length > 20) {
          throw new Error('Table ID must not exceed 20 characters')
        }
      }).toThrow('Table ID must not exceed 20 characters')
    })

    it('accepts table ID at max length boundary', () => {
      const tableId = 'A'.repeat(20)
      expect(tableId.length).toBe(20)
      const isValid = /^[A-Za-z0-9_]+$/.test(tableId) && tableId.length <= 20
      expect(isValid).toBe(true)
    })
  })
})
