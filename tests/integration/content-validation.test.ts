import { describe, it, expect } from 'vitest'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { z } from 'zod'

// ============================================================================
// Zod schema for Topic meta.json validation
// Mirrors the Topic interface from ~/lib/data/schemas.ts
// ============================================================================

const dataSourceRefSchema = z.object({
  id: z.string().optional(),
  provider: z.enum(['dst', 'folketinget', 'other']).optional(),
  name: z.string(),
  url: z.string().url(),
  tableId: z.string().optional(),
  retrievedAt: z.string(),
  license: z.string().optional(),
  citation: z.string().optional(),
})

const visualizationConfigSchema = z.object({
  id: z.string(),
  type: z.enum([
    'population-pyramid',
    'trend-line',
    'stacked-area',
    'grouped-bar',
    'denmark-map',
    'voting-record',
    'timeline',
    'comparison',
  ]),
  title: z.string(),
  description: z.string(),
  dataFile: z.string(),
  interpretiveGuidance: z.string(),
  commonMisconceptions: z.array(z.string()).optional(),
  accessibilityLabel: z.string(),
  sources: z.array(dataSourceRefSchema),
  config: z.record(z.unknown()),
})

const topicConnectionRefSchema = z.object({
  targetSlug: z.string(),
  relationship: z.string(),
  strength: z.enum(['strong', 'moderate', 'emerging']),
  supportingData: z.string().optional(),
  bidirectional: z.boolean(),
})

const topicMetaSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  heroImage: z.string().optional(),
  publishedAt: z.string(),
  updatedAt: z.string(),
  status: z.enum(['draft', 'published']),
  priority: z.number(),
  tags: z.array(z.string()),
  connections: z.array(topicConnectionRefSchema),
  visualizations: z.array(visualizationConfigSchema),
  dataSources: z.array(z.record(z.unknown())),
  politicalContext: z.record(z.unknown()).optional(),
})

// ============================================================================
// Content directory paths
// ============================================================================

const CONTENT_DIR = path.resolve(__dirname, '../../content/topics')

function getTopicDirs(): string[] {
  if (!fs.existsSync(CONTENT_DIR)) return []
  return fs
    .readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
    .map((d) => d.name)
}

// ============================================================================
// Tests
// ============================================================================

describe('Content validation', () => {
  const topicDirs = getTopicDirs()

  describe('valid meta.json passes validation', () => {
    it.each(topicDirs.length > 0 ? topicDirs : ['demografisk-udvikling'])(
      'topic "%s" has a valid meta.json',
      (slug) => {
        const metaPath = path.join(CONTENT_DIR, slug, 'meta.json')
        expect(fs.existsSync(metaPath), `meta.json must exist for topic "${slug}"`).toBe(true)

        const raw = fs.readFileSync(metaPath, 'utf-8')
        const parsed = JSON.parse(raw)

        const result = topicMetaSchema.safeParse(parsed)
        if (!result.success) {
          const messages = result.error.issues.map(
            (issue) => `  - ${issue.path.join('.')}: ${issue.message}`,
          )
          expect.fail(
            `meta.json for "${slug}" failed validation:\n${messages.join('\n')}`,
          )
        }

        expect(result.success).toBe(true)
      },
    )
  })

  describe('invalid meta.json (missing required fields) fails', () => {
    it('rejects meta.json missing slug', () => {
      const invalid = {
        title: 'Test',
        subtitle: 'Test subtitle',
        publishedAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
        status: 'draft',
        priority: 1,
        tags: [],
        connections: [],
        visualizations: [],
        dataSources: [],
      }

      const result = topicMetaSchema.safeParse(invalid)
      expect(result.success).toBe(false)
    })

    it('rejects meta.json missing title', () => {
      const invalid = {
        slug: 'test',
        subtitle: 'Test subtitle',
        publishedAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
        status: 'draft',
        priority: 1,
        tags: [],
        connections: [],
        visualizations: [],
        dataSources: [],
      }

      const result = topicMetaSchema.safeParse(invalid)
      expect(result.success).toBe(false)
    })

    it('rejects meta.json missing subtitle', () => {
      const invalid = {
        slug: 'test',
        title: 'Test',
        publishedAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
        status: 'draft',
        priority: 1,
        tags: [],
        connections: [],
        visualizations: [],
        dataSources: [],
      }

      const result = topicMetaSchema.safeParse(invalid)
      expect(result.success).toBe(false)
    })

    it('rejects meta.json with invalid status value', () => {
      const invalid = {
        slug: 'test',
        title: 'Test',
        subtitle: 'Test subtitle',
        publishedAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
        status: 'archived',
        priority: 1,
        tags: [],
        connections: [],
        visualizations: [],
        dataSources: [],
      }

      const result = topicMetaSchema.safeParse(invalid)
      expect(result.success).toBe(false)
    })

    it('rejects meta.json with empty slug', () => {
      const invalid = {
        slug: '',
        title: 'Test',
        subtitle: 'Test subtitle',
        publishedAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
        status: 'draft',
        priority: 1,
        tags: [],
        connections: [],
        visualizations: [],
        dataSources: [],
      }

      const result = topicMetaSchema.safeParse(invalid)
      expect(result.success).toBe(false)
    })

    it('rejects meta.json missing visualizations array', () => {
      const invalid = {
        slug: 'test',
        title: 'Test',
        subtitle: 'Test subtitle',
        publishedAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-01T00:00:00Z',
        status: 'draft',
        priority: 1,
        tags: [],
        connections: [],
        dataSources: [],
      }

      const result = topicMetaSchema.safeParse(invalid)
      expect(result.success).toBe(false)
    })
  })

  describe('data files must be valid JSON arrays', () => {
    it.each(topicDirs.length > 0 ? topicDirs : ['demografisk-udvikling'])(
      'all data files in topic "%s" are valid JSON arrays',
      (slug) => {
        const dataDir = path.join(CONTENT_DIR, slug, 'data')
        if (!fs.existsSync(dataDir)) return

        const files = fs.readdirSync(dataDir).filter((f) => f.endsWith('.json'))

        for (const file of files) {
          const filePath = path.join(dataDir, file)
          const raw = fs.readFileSync(filePath, 'utf-8')

          let parsed: unknown
          try {
            parsed = JSON.parse(raw)
          } catch {
            expect.fail(`${file} in topic "${slug}" is not valid JSON`)
          }

          expect(
            Array.isArray(parsed),
            `${file} in topic "${slug}" must be a JSON array, got ${typeof parsed}`,
          ).toBe(true)

          const arr = parsed as unknown[]
          expect(
            arr.length,
            `${file} in topic "${slug}" must not be empty`,
          ).toBeGreaterThan(0)
        }
      },
    )

    it('rejects non-array JSON data', () => {
      const invalidData = '{"key": "value"}'
      const parsed = JSON.parse(invalidData)
      expect(Array.isArray(parsed)).toBe(false)
    })

    it('rejects invalid JSON content', () => {
      const invalidJson = '{not valid json'
      expect(() => JSON.parse(invalidJson)).toThrow()
    })
  })

  describe('MDX file must exist if topic is published', () => {
    it.each(topicDirs.length > 0 ? topicDirs : ['demografisk-udvikling'])(
      'topic "%s" has index.mdx if published',
      (slug) => {
        const metaPath = path.join(CONTENT_DIR, slug, 'meta.json')
        if (!fs.existsSync(metaPath)) return

        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'))

        if (meta.status === 'published') {
          const mdxPath = path.join(CONTENT_DIR, slug, 'index.mdx')
          expect(
            fs.existsSync(mdxPath),
            `Published topic "${slug}" must have an index.mdx file`,
          ).toBe(true)

          const content = fs.readFileSync(mdxPath, 'utf-8')
          expect(
            content.trim().length,
            `index.mdx for published topic "${slug}" must not be empty`,
          ).toBeGreaterThan(0)
        }
      },
    )

    it('draft topics do not require index.mdx', () => {
      // A draft topic should not fail validation if index.mdx is missing
      const draftMeta = { status: 'draft' }
      const requiresMdx = draftMeta.status === 'published'
      expect(requiresMdx).toBe(false)
    })
  })

  describe('visualization dataFile references must exist', () => {
    it.each(topicDirs.length > 0 ? topicDirs : ['demografisk-udvikling'])(
      'all dataFile references in topic "%s" point to existing files',
      (slug) => {
        const metaPath = path.join(CONTENT_DIR, slug, 'meta.json')
        if (!fs.existsSync(metaPath)) return

        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'))

        if (!meta.visualizations || !Array.isArray(meta.visualizations)) return

        for (const viz of meta.visualizations) {
          if (!viz.dataFile) continue

          const dataFilePath = path.join(CONTENT_DIR, slug, 'data', viz.dataFile)
          expect(
            fs.existsSync(dataFilePath),
            `Visualization "${viz.id}" in topic "${slug}" references dataFile "${viz.dataFile}" which does not exist at ${dataFilePath}`,
          ).toBe(true)
        }
      },
    )

    it('detects missing dataFile reference', () => {
      const vizConfig = {
        id: 'test-viz',
        dataFile: 'nonexistent-file.json',
      }

      const fakePath = path.join(CONTENT_DIR, '__nonexistent__', 'data', vizConfig.dataFile)
      expect(fs.existsSync(fakePath)).toBe(false)
    })
  })
})
