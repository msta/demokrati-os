import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createElement } from 'react'
import type { PopulationDataPoint } from '~/lib/data/schemas'

// ---------------------------------------------------------------------------
// Mock visx modules so the chart renders in jsdom without canvas or layout.
// ---------------------------------------------------------------------------

vi.mock('@visx/shape', () => ({
  Bar: ({ children, ...props }: Record<string, unknown>) =>
    createElement('rect', { 'data-testid': 'visx-bar', ...props }),
}))

vi.mock('@visx/scale', () => ({
  scaleBand: <T,>({ domain, range: r, padding: _p }: { domain?: T[]; range?: number[]; padding?: number } = {}) => {
    const scale = ((_v: T) => 0) as unknown as Record<string, unknown>
    scale.domain = (d?: T[]) => (d ? scale : domain ?? [])
    scale.range = (rng?: number[]) => (rng ? scale : r ?? [])
    scale.rangeRound = () => scale
    scale.padding = () => scale
    scale.bandwidth = () => 20
    return scale
  },
  scaleLinear: <T,>({ domain, range: r, nice: _n }: { domain?: T[]; range?: number[]; nice?: boolean } = {}) => {
    const scale = ((_v: T) => 0) as unknown as Record<string, unknown>
    scale.domain = (d?: T[]) => (d ? scale : domain ?? [])
    scale.range = (rng?: number[]) => (rng ? scale : r ?? [])
    scale.rangeRound = () => scale
    scale.nice = () => scale
    return scale
  },
}))

vi.mock('@visx/group', () => ({
  Group: ({ children, ...rest }: Record<string, unknown>) =>
    createElement('g', { 'data-testid': 'visx-group', ...rest }, children as undefined),
}))

vi.mock('@visx/axis', () => ({
  AxisBottom: () => createElement('g', { 'data-testid': 'visx-axis-bottom' }),
  AxisLeft: () => createElement('g', { 'data-testid': 'visx-axis-left' }),
}))

// ---------------------------------------------------------------------------
// Sample data — two years, five age groups each
// ---------------------------------------------------------------------------

const sampleData: PopulationDataPoint[] = [
  { year: 2023, ageGroup: '0-4', male: 160000, female: 152000 },
  { year: 2023, ageGroup: '5-9', male: 170000, female: 163000 },
  { year: 2023, ageGroup: '10-14', male: 175000, female: 168000 },
  { year: 2023, ageGroup: '60-64', male: 185000, female: 190000 },
  { year: 2023, ageGroup: '80+', male: 95000, female: 130000 },
  { year: 2020, ageGroup: '0-4', male: 155000, female: 148000 },
  { year: 2020, ageGroup: '5-9', male: 165000, female: 158000 },
  { year: 2020, ageGroup: '10-14', male: 172000, female: 165000 },
  { year: 2020, ageGroup: '60-64', male: 180000, female: 186000 },
  { year: 2020, ageGroup: '80+', male: 88000, female: 122000 },
]

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('PopulationPyramid', () => {
  let PopulationPyramid: React.ComponentType<{
    data: PopulationDataPoint[]
    width: number
    height: number
    selectedYear?: number
  }>

  beforeEach(async () => {
    const mod = await import('~/components/charts/PopulationPyramid')
    PopulationPyramid = mod.PopulationPyramid ?? mod.default
  })

  it('renders an SVG element when given valid data', () => {
    const { container } = render(
      createElement(PopulationPyramid, {
        data: sampleData,
        width: 600,
        height: 400,
      }),
    )

    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
  })

  it('renders male and female bars for each age group', () => {
    const { container } = render(
      createElement(PopulationPyramid, {
        data: sampleData,
        width: 600,
        height: 400,
      }),
    )

    // Default year is most recent (2023) with 5 age groups.
    // Each age group has one male bar and one female bar = 10 total.
    const bars = container.querySelectorAll('rect[data-testid="visx-bar"]')
    expect(bars.length).toBe(10)
  })

  it('wraps the chart in a figure with an accessible aria-label', () => {
    render(
      createElement(PopulationPyramid, {
        data: sampleData,
        width: 600,
        height: 400,
      }),
    )

    const figure = screen.getByRole('figure')
    expect(figure).toBeInTheDocument()
    expect(figure).toHaveAttribute('aria-label')
    // The aria-label should mention the displayed year
    expect(figure.getAttribute('aria-label')).toContain('2023')
  })

  it('filters data to selectedYear and reflects it in the caption', () => {
    render(
      createElement(PopulationPyramid, {
        data: sampleData,
        width: 600,
        height: 400,
        selectedYear: 2020,
      }),
    )

    // The figcaption should show the selected year
    expect(screen.getByText(/2020/)).toBeInTheDocument()

    // The aria-label should also reference 2020
    const figure = screen.getByRole('figure')
    expect(figure.getAttribute('aria-label')).toContain('2020')
  })

  it('renders legend entries for Mænd and Kvinder', () => {
    render(
      createElement(PopulationPyramid, {
        data: sampleData,
        width: 600,
        height: 400,
      }),
    )

    expect(screen.getByText('Mænd')).toBeInTheDocument()
    expect(screen.getByText('Kvinder')).toBeInTheDocument()
  })
})
