/**
 * validate-content.ts
 *
 * Scans all topic meta.json files in content/topics/ and validates them
 * against the Topic schema. Checks that referenced data files and MDX files exist.
 *
 * Usage:
 *   npx tsx scripts/validate-content.ts
 *
 * Exit codes:
 *   0 - All content is valid
 *   1 - One or more validation errors found
 */

import * as fs from 'node:fs'
import * as path from 'node:path'
import { z } from 'zod'

// ---------------------------------------------------------------------------
// Zod schemas (mirrors ~/lib/data/schemas.ts Topic interface)
// ---------------------------------------------------------------------------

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
  id: z.string().min(1),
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
  title: z.string().min(1),
  description: z.string().min(1),
  dataFile: z.string().min(1),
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

// ---------------------------------------------------------------------------
// Validation logic
// ---------------------------------------------------------------------------

interface ValidationError {
  topic: string
  file: string
  message: string
}

function findTopicDirs(contentDir: string): string[] {
  if (!fs.existsSync(contentDir)) {
    return []
  }

  return fs
    .readdirSync(contentDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('_'))
    .map((entry) => entry.name)
}

function validateTopic(contentDir: string, slug: string): ValidationError[] {
  const errors: ValidationError[] = []
  const topicDir = path.join(contentDir, slug)
  const metaPath = path.join(topicDir, 'meta.json')

  // Check meta.json exists
  if (!fs.existsSync(metaPath)) {
    errors.push({
      topic: slug,
      file: 'meta.json',
      message: 'meta.json file is missing',
    })
    return errors
  }

  // Parse meta.json
  let raw: string
  let parsed: unknown
  try {
    raw = fs.readFileSync(metaPath, 'utf-8')
    parsed = JSON.parse(raw)
  } catch (e) {
    errors.push({
      topic: slug,
      file: 'meta.json',
      message: `Failed to parse meta.json: ${e instanceof Error ? e.message : String(e)}`,
    })
    return errors
  }

  // Validate against schema
  const result = topicMetaSchema.safeParse(parsed)
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push({
        topic: slug,
        file: 'meta.json',
        message: `Schema error at "${issue.path.join('.')}": ${issue.message}`,
      })
    }
    return errors
  }

  const meta = result.data

  // Check dataFile references exist
  for (const viz of meta.visualizations) {
    const dataFilePath = path.join(topicDir, 'data', viz.dataFile)
    if (!fs.existsSync(dataFilePath)) {
      errors.push({
        topic: slug,
        file: `data/${viz.dataFile}`,
        message: `Visualization "${viz.id}" references dataFile "${viz.dataFile}" which does not exist`,
      })
    } else {
      // Validate data file is valid JSON array
      try {
        const dataRaw = fs.readFileSync(dataFilePath, 'utf-8')
        const dataParsed = JSON.parse(dataRaw)
        if (!Array.isArray(dataParsed)) {
          errors.push({
            topic: slug,
            file: `data/${viz.dataFile}`,
            message: `Data file "${viz.dataFile}" must be a JSON array, got ${typeof dataParsed}`,
          })
        } else if (dataParsed.length === 0) {
          errors.push({
            topic: slug,
            file: `data/${viz.dataFile}`,
            message: `Data file "${viz.dataFile}" is an empty array`,
          })
        }
      } catch (e) {
        errors.push({
          topic: slug,
          file: `data/${viz.dataFile}`,
          message: `Data file "${viz.dataFile}" is not valid JSON: ${e instanceof Error ? e.message : String(e)}`,
        })
      }
    }
  }

  // Check MDX exists for published topics
  if (meta.status === 'published') {
    const mdxPath = path.join(topicDir, 'index.mdx')
    if (!fs.existsSync(mdxPath)) {
      errors.push({
        topic: slug,
        file: 'index.mdx',
        message: 'Published topic must have an index.mdx file',
      })
    } else {
      const mdxContent = fs.readFileSync(mdxPath, 'utf-8')
      if (mdxContent.trim().length === 0) {
        errors.push({
          topic: slug,
          file: 'index.mdx',
          message: 'index.mdx file is empty',
        })
      }
    }
  }

  return errors
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  const contentDir = path.resolve(__dirname, '..', 'content', 'topics')

  console.log(`Validating content in: ${contentDir}`)
  console.log('')

  const topicDirs = findTopicDirs(contentDir)

  if (topicDirs.length === 0) {
    console.log('No topic directories found.')
    process.exit(0)
  }

  console.log(`Found ${topicDirs.length} topic(s): ${topicDirs.join(', ')}`)
  console.log('')

  const allErrors: ValidationError[] = []

  for (const slug of topicDirs) {
    const errors = validateTopic(contentDir, slug)
    allErrors.push(...errors)

    if (errors.length === 0) {
      console.log(`  [PASS] ${slug}`)
    } else {
      console.log(`  [FAIL] ${slug}`)
      for (const err of errors) {
        console.log(`         - ${err.file}: ${err.message}`)
      }
    }
  }

  console.log('')

  if (allErrors.length > 0) {
    console.error(`Validation failed with ${allErrors.length} error(s).`)
    process.exit(1)
  }

  console.log('All content is valid.')
  process.exit(0)
}

main()
