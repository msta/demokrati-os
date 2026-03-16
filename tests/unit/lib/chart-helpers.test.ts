import { describe, it, expect } from 'vitest'
import {
  CHART_COLORS,
  getPartyColor,
  getChartColor,
  getChartDimensions,
  getInnerDimensions,
  parseAgeGroup,
  sortAgeGroups,
  calculateVotePercentages,
} from '~/lib/utils/chart-helpers'

describe('Chart helpers', () => {
  describe('CHART_COLORS', () => {
    it('contains 8 accessible color values', () => {
      expect(CHART_COLORS).toHaveLength(8)
      for (const color of CHART_COLORS) {
        expect(color).toMatch(/^#[0-9a-f]{6}$/i)
      }
    })
  })

  describe('getChartColor', () => {
    it('returns colors from the palette by index', () => {
      expect(getChartColor(0)).toBe(CHART_COLORS[0])
      expect(getChartColor(3)).toBe(CHART_COLORS[3])
    })

    it('wraps around when index exceeds palette length', () => {
      expect(getChartColor(8)).toBe(CHART_COLORS[0])
      expect(getChartColor(10)).toBe(CHART_COLORS[2])
    })
  })

  describe('getPartyColor', () => {
    it('returns correct hex for Socialdemokratiet (A)', () => {
      expect(getPartyColor('A')).toBe('#E4002B')
    })

    it('returns correct hex for Venstre (V)', () => {
      expect(getPartyColor('V')).toBe('#004B87')
    })

    it('returns correct hex for Enhedslisten (OE)', () => {
      expect(getPartyColor('Ø')).toBe('#E6801A')
    })

    it('returns fallback gray for unknown party letter', () => {
      expect(getPartyColor('X')).toBe('#999999')
    })

    it('uses party.color when given a Party object', () => {
      const party = { letter: 'A', name: 'Socialdemokratiet', color: '#E4002B', shortName: 'S' }
      expect(getPartyColor(party)).toBe('#E4002B')
    })
  })

  describe('getChartDimensions', () => {
    it('returns mobile dimensions for widths under 640', () => {
      const dims = getChartDimensions(320)

      expect(dims.width).toBe(320)
      expect(dims.margin).toEqual({ top: 20, right: 16, bottom: 40, left: 48 })
      // Height should be capped at 300 for mobile
      expect(dims.height).toBeLessThanOrEqual(300)
    })

    it('returns desktop dimensions for widths at or above 640', () => {
      const dims = getChartDimensions(1200)

      expect(dims.width).toBe(1200)
      expect(dims.margin).toEqual({ top: 24, right: 24, bottom: 48, left: 64 })
      // Height should be capped at 500 for desktop
      expect(dims.height).toBeLessThanOrEqual(500)
    })

    it('respects custom aspect ratio', () => {
      const dims16x9 = getChartDimensions(800)
      const dims4x3 = getChartDimensions(800, 4 / 3)

      // 4:3 aspect ratio produces taller chart than 16:9
      expect(dims4x3.height).toBeGreaterThan(dims16x9.height)
    })

    it('uses 16/9 as default aspect ratio', () => {
      const dims = getChartDimensions(800)
      const expectedHeight = Math.min(Math.round(800 / (16 / 9)), 500)
      expect(dims.height).toBe(expectedHeight)
    })
  })

  describe('getInnerDimensions', () => {
    it('subtracts margins from outer dimensions', () => {
      const dims = {
        width: 800,
        height: 450,
        margin: { top: 24, right: 24, bottom: 48, left: 64 },
      }
      const inner = getInnerDimensions(dims)

      expect(inner.innerWidth).toBe(800 - 64 - 24) // 712
      expect(inner.innerHeight).toBe(450 - 24 - 48) // 378
    })
  })

  describe('parseAgeGroup', () => {
    it('parses range format like "20-24"', () => {
      expect(parseAgeGroup('20-24')).toEqual({ min: 20, max: 24 })
    })

    it('parses range with text like "20-24 år"', () => {
      expect(parseAgeGroup('20-24 år')).toEqual({ min: 20, max: 24 })
    })

    it('parses single age with plus like "100+"', () => {
      expect(parseAgeGroup('100+')).toEqual({ min: 100, max: 150 })
    })

    it('parses single age number', () => {
      expect(parseAgeGroup('5')).toEqual({ min: 5, max: 150 })
    })

    it('returns zero range for unparseable input', () => {
      expect(parseAgeGroup('unknown')).toEqual({ min: 0, max: 0 })
    })
  })

  describe('sortAgeGroups', () => {
    it('sorts age groups by minimum age ascending', () => {
      const unsorted = ['40-44', '0-4', '20-24', '80+', '10-14']
      const sorted = sortAgeGroups(unsorted)

      expect(sorted).toEqual(['0-4', '10-14', '20-24', '40-44', '80+'])
    })

    it('does not mutate the original array', () => {
      const original = ['20-24', '0-4']
      const copy = [...original]
      sortAgeGroups(original)

      expect(original).toEqual(copy)
    })

    it('handles empty array', () => {
      expect(sortAgeGroups([])).toEqual([])
    })
  })

  describe('calculateVotePercentages', () => {
    it('calculates correct percentages for a typical vote', () => {
      const result = calculateVotePercentages({
        for: 60,
        imod: 30,
        fraværende: 10,
      })

      expect(result.for).toBe(60)
      expect(result.imod).toBe(30)
      expect(result.fraværende).toBe(10)
    })

    it('returns all zeros when total is zero', () => {
      const result = calculateVotePercentages({
        for: 0,
        imod: 0,
        fraværende: 0,
      })

      expect(result).toEqual({ for: 0, imod: 0, fraværende: 0 })
    })

    it('rounds percentages to integers', () => {
      const result = calculateVotePercentages({
        for: 1,
        imod: 1,
        fraværende: 1,
      })

      // 1/3 = 33.33... should round to 33
      expect(result.for).toBe(33)
      expect(result.imod).toBe(33)
      expect(result.fraværende).toBe(33)
    })

    it('handles unanimous vote', () => {
      const result = calculateVotePercentages({
        for: 179,
        imod: 0,
        fraværende: 0,
      })

      expect(result.for).toBe(100)
      expect(result.imod).toBe(0)
      expect(result.fraværende).toBe(0)
    })
  })
})
