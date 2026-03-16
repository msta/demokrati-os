import type { Party } from '../data/schemas'

// Accessible color palette — meets 4.5:1 contrast against white
export const CHART_COLORS = [
  '#1e40af', // blue-800
  '#9f1239', // rose-800
  '#166534', // green-800
  '#9a3412', // orange-800
  '#6b21a8', // purple-800
  '#0e7490', // cyan-800
  '#854d0e', // yellow-800
  '#374151', // gray-700
] as const

export function getPartyColor(party: Party | string): string {
  if (typeof party === 'string') {
    const colors: Record<string, string> = {
      A: '#E4002B',
      B: '#E07700',
      C: '#00583C',
      F: '#D71920',
      I: '#00A99D',
      O: '#005078',
      V: '#004B87',
      Ø: '#E6801A',
      Å: '#2B8738',
      M: '#733280',
      D: '#004450',
      Æ: '#0F854B',
    }
    return colors[party.toUpperCase()] || '#999999'
  }
  return party.color
}

export function getChartColor(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length]
}

// Responsive chart dimensions
export interface ChartDimensions {
  width: number
  height: number
  margin: { top: number; right: number; bottom: number; left: number }
}

export function getChartDimensions(
  containerWidth: number,
  aspectRatio = 16 / 9,
): ChartDimensions {
  const isMobile = containerWidth < 640
  const margin = isMobile
    ? { top: 20, right: 16, bottom: 40, left: 48 }
    : { top: 24, right: 24, bottom: 48, left: 64 }

  const height = Math.min(
    Math.round(containerWidth / aspectRatio),
    isMobile ? 300 : 500,
  )

  return { width: containerWidth, height, margin }
}

export function getInnerDimensions(dims: ChartDimensions) {
  return {
    innerWidth: dims.width - dims.margin.left - dims.margin.right,
    innerHeight: dims.height - dims.margin.top - dims.margin.bottom,
  }
}

// Age group helpers for population pyramid
export function parseAgeGroup(ageGroup: string): { min: number; max: number } {
  const match = ageGroup.match(/(\d+)-(\d+)/)
  if (match) return { min: Number(match[1]), max: Number(match[2]) }
  const single = ageGroup.match(/(\d+)\+?/)
  if (single) return { min: Number(single[1]), max: 150 }
  return { min: 0, max: 0 }
}

export function sortAgeGroups(groups: string[]): string[] {
  return [...groups].sort((a, b) => parseAgeGroup(a).min - parseAgeGroup(b).min)
}

// Vote breakdown helpers
export function calculateVotePercentages(counts: {
  for: number
  imod: number
  fraværende: number
}) {
  const total = counts.for + counts.imod + counts.fraværende
  if (total === 0) return { for: 0, imod: 0, fraværende: 0 }
  return {
    for: Math.round((counts.for / total) * 100),
    imod: Math.round((counts.imod / total) * 100),
    fraværende: Math.round((counts.fraværende / total) * 100),
  }
}
