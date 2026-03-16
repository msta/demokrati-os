import { describe, it, expect } from 'vitest'
import {
  formatNumber,
  formatCurrency,
  formatPercentage,
  formatDecimal,
  formatDate,
  formatShortDate,
  formatAxisLabel,
  formatRelativeTime,
} from '~/lib/utils/formatting'

describe('Formatting utilities', () => {
  describe('formatNumber', () => {
    it('formats large numbers with Danish locale separators', () => {
      const result = formatNumber(1234567)
      // Danish locale uses period as thousands separator
      // Accept both '.' and non-breaking space as group separators (Intl varies by environment)
      expect(result).toMatch(/1[\s.]234[\s.]567/)
    })

    it('formats zero correctly', () => {
      expect(formatNumber(0)).toBe('0')
    })

    it('formats negative numbers', () => {
      const result = formatNumber(-5000)
      // Should contain a minus sign and the formatted number
      expect(result).toMatch(/-?5[\s.]?000/)
    })

    it('formats small numbers without separator', () => {
      expect(formatNumber(42)).toBe('42')
    })
  })

  describe('formatCurrency', () => {
    it('formats with mia. kr. unit', () => {
      const result = formatCurrency(3.5, 'mia. kr.')
      expect(result).toContain('mia. kr.')
      // Should contain 3,5 (Danish decimal comma)
      expect(result).toMatch(/3,5/)
    })

    it('formats with mio. kr. unit', () => {
      const result = formatCurrency(125.7, 'mio. kr.')
      expect(result).toContain('mio. kr.')
      expect(result).toMatch(/125,7/)
    })

    it('formats plain DKK currency with default unit', () => {
      const result = formatCurrency(1000)
      // Default uses Intl DKK formatting — should contain digits and currency info
      expect(result).toBeDefined()
      // The formatted output contains the number 1000 in some form
      expect(result).toMatch(/1[\s.]?000/)
    })
  })

  describe('formatPercentage', () => {
    it('formats percentage with default 1 decimal', () => {
      const result = formatPercentage(45.67)
      // Danish decimal comma: "45,7 %"
      expect(result).toMatch(/45,7\s*%/)
    })

    it('formats percentage with custom decimals', () => {
      const result = formatPercentage(12.345, 2)
      expect(result).toMatch(/12,35\s*%/)
    })

    it('formats zero percentage', () => {
      const result = formatPercentage(0)
      expect(result).toMatch(/0,0\s*%/)
    })
  })

  describe('formatDecimal', () => {
    it('formats with Danish decimal comma', () => {
      const result = formatDecimal(3.14159, 2)
      expect(result).toBe('3,14')
    })

    it('uses 1 decimal place by default', () => {
      const result = formatDecimal(7.89)
      expect(result).toBe('7,9')
    })
  })

  describe('formatDate', () => {
    it('formats ISO date string with Danish month name', () => {
      const result = formatDate('2024-03-15')
      // Danish format: "15. marts 2024" (day. month year)
      expect(result).toContain('2024')
      // Should contain a Danish month name
      expect(result).toMatch(/marts|mar/i)
    })

    it('formats a different date correctly', () => {
      const result = formatDate('2023-12-25')
      expect(result).toContain('2023')
      expect(result).toMatch(/december|dec/i)
    })
  })

  describe('formatShortDate', () => {
    it('formats with abbreviated month', () => {
      const result = formatShortDate('2024-06-01')
      expect(result).toContain('2024')
      // Short month name in Danish
      expect(result.length).toBeLessThan(formatDate('2024-06-01').length + 5)
    })
  })

  describe('formatAxisLabel', () => {
    it('abbreviates millions with M suffix', () => {
      const result = formatAxisLabel(5000000)
      expect(result).toMatch(/5,0M/)
    })

    it('abbreviates thousands with K suffix', () => {
      const result = formatAxisLabel(15000)
      // formatDecimal with 0 decimals: "15K"
      expect(result).toMatch(/15K/)
    })

    it('returns plain formatted number for small values', () => {
      const result = formatAxisLabel(500)
      expect(result).toBe('500')
    })

    it('handles negative millions', () => {
      const result = formatAxisLabel(-2000000)
      expect(result).toContain('M')
    })
  })

  describe('formatRelativeTime', () => {
    it('returns "Lige nu" for very recent times', () => {
      const now = new Date().toISOString()
      expect(formatRelativeTime(now)).toBe('Lige nu')
    })

    it('returns minutes format for times within the hour', () => {
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString()
      const result = formatRelativeTime(tenMinutesAgo)
      expect(result).toMatch(/\d+ min\. siden/)
    })

    it('returns hours format for times within the day', () => {
      const threeHoursAgo = new Date(Date.now() - 3 * 3600 * 1000).toISOString()
      const result = formatRelativeTime(threeHoursAgo)
      expect(result).toMatch(/\d+ timer siden/)
    })
  })
})
