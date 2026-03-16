import type { Topic, TopicSummary } from '../data/schemas'
import fs from 'node:fs'
import path from 'node:path'

const CONTENT_DIR = path.join(process.cwd(), 'content', 'topics')

export function getPublishedTopics(): TopicSummary[] {
  if (!fs.existsSync(CONTENT_DIR)) return []

  const dirs = fs.readdirSync(CONTENT_DIR).filter((d) => {
    if (d.startsWith('_')) return false
    const metaPath = path.join(CONTENT_DIR, d, 'meta.json')
    return fs.existsSync(metaPath)
  })

  const topics: TopicSummary[] = []

  for (const dir of dirs) {
    const metaPath = path.join(CONTENT_DIR, dir, 'meta.json')
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as Topic

    if (meta.status !== 'published') continue

    topics.push({
      slug: meta.slug,
      title: meta.title,
      subtitle: meta.subtitle,
      heroImage: meta.heroImage,
      tags: meta.tags,
      updatedAt: meta.updatedAt,
      visualizationCount: meta.visualizations.length,
    })
  }

  return topics.sort((a, b) => {
    const metaA = getTopicMeta(a.slug)
    const metaB = getTopicMeta(b.slug)
    return (metaA?.priority ?? 99) - (metaB?.priority ?? 99)
  })
}

export function getTopicMeta(slug: string): Topic | null {
  const metaPath = path.join(CONTENT_DIR, slug, 'meta.json')
  if (!fs.existsSync(metaPath)) return null
  return JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as Topic
}

export function getTopicContent(slug: string): string | null {
  const mdxPath = path.join(CONTENT_DIR, slug, 'index.mdx')
  if (!fs.existsSync(mdxPath)) return null
  return fs.readFileSync(mdxPath, 'utf-8')
}

export function getTopicData(slug: string, dataFile: string): unknown[] {
  const dataPath = path.join(CONTENT_DIR, slug, 'data', dataFile)
  if (!fs.existsSync(dataPath)) return []
  return JSON.parse(fs.readFileSync(dataPath, 'utf-8')) as unknown[]
}

export function getAllTags(): string[] {
  const topics = getPublishedTopics()
  const tagSet = new Set<string>()
  for (const topic of topics) {
    for (const tag of topic.tags) tagSet.add(tag)
  }
  return Array.from(tagSet).sort()
}
