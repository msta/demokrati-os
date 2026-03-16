import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Topic } from '~/lib/data/schemas'

// Mock node:fs
vi.mock('node:fs', () => ({
  default: {
    existsSync: vi.fn(),
    readdirSync: vi.fn(),
    readFileSync: vi.fn(),
  },
  existsSync: vi.fn(),
  readdirSync: vi.fn(),
  readFileSync: vi.fn(),
}))

// Mock node:path to behave predictably
vi.mock('node:path', () => ({
  default: {
    join: (...segments: string[]) => segments.join('/'),
  },
  join: (...segments: string[]) => segments.join('/'),
}))

import fs from 'node:fs'
import {
  getPublishedTopics,
  getTopicMeta,
  getTopicContent,
  getTopicData,
  getAllTags,
} from '~/lib/content/topics'

const mockExistsSync = vi.mocked(fs.existsSync)
const mockReaddirSync = vi.mocked(fs.readdirSync)
const mockReadFileSync = vi.mocked(fs.readFileSync)

function makeTopic(overrides: Partial<Topic> = {}): Topic {
  return {
    slug: 'test-topic',
    title: 'Test Topic',
    subtitle: 'A test topic',
    publishedAt: '2024-01-01',
    updatedAt: '2024-03-01',
    status: 'published',
    priority: 1,
    tags: ['test', 'demo'],
    connections: [],
    visualizations: [
      {
        id: 'viz-1',
        type: 'trend-line',
        title: 'Test Viz',
        description: 'A test visualization',
        dataFile: 'data.json',
        interpretiveGuidance: 'Test guidance',
        accessibilityLabel: 'Test label',
        sources: [],
        config: {},
      },
    ],
    dataSources: [],
    ...overrides,
  }
}

describe('Topics content loader', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getPublishedTopics', () => {
    it('returns empty array when content directory does not exist', () => {
      mockExistsSync.mockReturnValue(false)

      const result = getPublishedTopics()

      expect(result).toEqual([])
    })

    it('filters out draft topics', () => {
      // CONTENT_DIR exists
      mockExistsSync.mockImplementation((p: unknown) => {
        const path = p as string
        if (path.endsWith('topics')) return true
        if (path.endsWith('meta.json')) return true
        return false
      })

      mockReaddirSync.mockReturnValue([
        'published-topic' as unknown as import('fs').Dirent,
        'draft-topic' as unknown as import('fs').Dirent,
      ])

      const publishedMeta = makeTopic({
        slug: 'published-topic',
        title: 'Published',
        status: 'published',
        priority: 1,
      })
      const draftMeta = makeTopic({
        slug: 'draft-topic',
        title: 'Draft',
        status: 'draft',
        priority: 2,
      })

      mockReadFileSync.mockImplementation((p: unknown) => {
        const path = p as string
        if (path.includes('published-topic')) return JSON.stringify(publishedMeta)
        if (path.includes('draft-topic')) return JSON.stringify(draftMeta)
        return '{}'
      })

      const result = getPublishedTopics()

      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Published')
    })

    it('filters out directories starting with underscore', () => {
      mockExistsSync.mockReturnValue(true)

      mockReaddirSync.mockReturnValue([
        '_drafts' as unknown as import('fs').Dirent,
        'valid-topic' as unknown as import('fs').Dirent,
      ])

      const validMeta = makeTopic({
        slug: 'valid-topic',
        title: 'Valid Topic',
        status: 'published',
        priority: 1,
      })

      mockReadFileSync.mockImplementation((p: unknown) => {
        const path = p as string
        if (path.includes('valid-topic')) return JSON.stringify(validMeta)
        return '{}'
      })

      const result = getPublishedTopics()

      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Valid Topic')
    })

    it('returns TopicSummary with correct visualizationCount', () => {
      mockExistsSync.mockReturnValue(true)
      mockReaddirSync.mockReturnValue([
        'topic-a' as unknown as import('fs').Dirent,
      ])

      const topicMeta = makeTopic({
        slug: 'topic-a',
        title: 'Topic A',
        status: 'published',
        priority: 1,
        visualizations: [
          {
            id: 'v1',
            type: 'trend-line',
            title: 'V1',
            description: '',
            dataFile: 'd.json',
            interpretiveGuidance: '',
            accessibilityLabel: '',
            sources: [],
            config: {},
          },
          {
            id: 'v2',
            type: 'grouped-bar',
            title: 'V2',
            description: '',
            dataFile: 'd2.json',
            interpretiveGuidance: '',
            accessibilityLabel: '',
            sources: [],
            config: {},
          },
        ],
      })

      mockReadFileSync.mockReturnValue(JSON.stringify(topicMeta))

      const result = getPublishedTopics()

      expect(result[0].visualizationCount).toBe(2)
    })

    it('sorts published topics by priority', () => {
      mockExistsSync.mockReturnValue(true)
      mockReaddirSync.mockReturnValue([
        'low-priority' as unknown as import('fs').Dirent,
        'high-priority' as unknown as import('fs').Dirent,
      ])

      const lowPriority = makeTopic({
        slug: 'low-priority',
        title: 'Low Priority',
        status: 'published',
        priority: 10,
      })
      const highPriority = makeTopic({
        slug: 'high-priority',
        title: 'High Priority',
        status: 'published',
        priority: 1,
      })

      mockReadFileSync.mockImplementation((p: unknown) => {
        const path = p as string
        if (path.includes('low-priority')) return JSON.stringify(lowPriority)
        if (path.includes('high-priority')) return JSON.stringify(highPriority)
        return '{}'
      })

      const result = getPublishedTopics()

      expect(result[0].title).toBe('High Priority')
      expect(result[1].title).toBe('Low Priority')
    })
  })

  describe('getTopicMeta', () => {
    it('returns null for missing slugs', () => {
      mockExistsSync.mockReturnValue(false)

      const result = getTopicMeta('nonexistent-slug')

      expect(result).toBeNull()
    })

    it('returns Topic object for valid slug', () => {
      mockExistsSync.mockReturnValue(true)

      const topicMeta = makeTopic({ slug: 'economy', title: 'Danish Economy' })
      mockReadFileSync.mockReturnValue(JSON.stringify(topicMeta))

      const result = getTopicMeta('economy')

      expect(result).not.toBeNull()
      expect(result!.slug).toBe('economy')
      expect(result!.title).toBe('Danish Economy')
      expect(result!.status).toBe('published')
    })
  })

  describe('getTopicContent', () => {
    it('returns null when MDX file does not exist', () => {
      mockExistsSync.mockReturnValue(false)

      const result = getTopicContent('missing-topic')

      expect(result).toBeNull()
    })

    it('returns MDX content string when file exists', () => {
      mockExistsSync.mockReturnValue(true)
      mockReadFileSync.mockReturnValue('# Hello World\n\nSome MDX content.')

      const result = getTopicContent('valid-topic')

      expect(result).toBe('# Hello World\n\nSome MDX content.')
    })
  })

  describe('getTopicData', () => {
    it('returns empty array when data file does not exist', () => {
      mockExistsSync.mockReturnValue(false)

      const result = getTopicData('some-topic', 'missing.json')

      expect(result).toEqual([])
    })

    it('returns parsed JSON array when file exists', () => {
      mockExistsSync.mockReturnValue(true)
      const data = [{ year: 2023, value: 100 }, { year: 2024, value: 200 }]
      mockReadFileSync.mockReturnValue(JSON.stringify(data))

      const result = getTopicData('some-topic', 'data.json')

      expect(result).toEqual(data)
    })
  })

  describe('getAllTags', () => {
    it('aggregates tags from all published topics and returns sorted unique list', () => {
      mockExistsSync.mockReturnValue(true)
      mockReaddirSync.mockReturnValue([
        'topic-a' as unknown as import('fs').Dirent,
        'topic-b' as unknown as import('fs').Dirent,
      ])

      const topicA = makeTopic({
        slug: 'topic-a',
        title: 'Topic A',
        status: 'published',
        priority: 1,
        tags: ['economy', 'labor'],
      })
      const topicB = makeTopic({
        slug: 'topic-b',
        title: 'Topic B',
        status: 'published',
        priority: 2,
        tags: ['labor', 'health', 'education'],
      })

      mockReadFileSync.mockImplementation((p: unknown) => {
        const path = p as string
        if (path.includes('topic-a')) return JSON.stringify(topicA)
        if (path.includes('topic-b')) return JSON.stringify(topicB)
        return '{}'
      })

      const tags = getAllTags()

      expect(tags).toEqual(['economy', 'education', 'health', 'labor'])
    })

    it('returns empty array when no topics exist', () => {
      mockExistsSync.mockReturnValue(false)

      const tags = getAllTags()

      expect(tags).toEqual([])
    })

    it('deduplicates tags across topics', () => {
      mockExistsSync.mockReturnValue(true)
      mockReaddirSync.mockReturnValue([
        'topic-1' as unknown as import('fs').Dirent,
        'topic-2' as unknown as import('fs').Dirent,
      ])

      const topic1 = makeTopic({
        slug: 'topic-1',
        status: 'published',
        priority: 1,
        tags: ['shared-tag', 'unique-a'],
      })
      const topic2 = makeTopic({
        slug: 'topic-2',
        status: 'published',
        priority: 2,
        tags: ['shared-tag', 'unique-b'],
      })

      mockReadFileSync.mockImplementation((p: unknown) => {
        const path = p as string
        if (path.includes('topic-1')) return JSON.stringify(topic1)
        if (path.includes('topic-2')) return JSON.stringify(topic2)
        return '{}'
      })

      const tags = getAllTags()

      const sharedCount = tags.filter((t) => t === 'shared-tag').length
      expect(sharedCount).toBe(1)
      expect(tags).toContain('unique-a')
      expect(tags).toContain('unique-b')
    })
  })
})
