import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createElement } from 'react'
import type { TimeSeriesDataPoint } from '~/lib/data/schemas'

// ---------------------------------------------------------------------------
// Mock visx modules so the chart renders in jsdom
// ---------------------------------------------------------------------------

vi.mock('@visx/shape', () => ({
  LinePath: (props: Record<string, unknown>) =>
    createElement('path', { 'data-testid': 'visx-line-path', ...props }),
}))

vi.mock('@visx/curve', () => ({
  curveMonotoneX: undefined,
}))

vi.mock('@visx/scale', () => ({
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
// Sample data — two categories (healthcare + eldercare)
// ---------------------------------------------------------------------------

const sampleData: TimeSeriesDataPoint[] = [
  { year: 2018, value: 195, label: 'Sundhedsudgifter', unit: 'mia. kr.', category: 'healthcare' },
  { year: 2019, value: 202, label: 'Sundhedsudgifter', unit: 'mia. kr.', category: 'healthcare' },
  { year: 2020, value: 215, label: 'Sundhedsudgifter', unit: 'mia. kr.', category: 'healthcare' },
  { year: 2021, value: 225, label: 'Sundhedsudgifter', unit: 'mia. kr.', category: 'healthcare' },
  { year: 2022, value: 238, label: 'Sundhedsudgifter', unit: 'mia. kr.', category: 'healthcare' },
  { year: 2018, value: 55, label: 'Ældrepleje', unit: 'mia. kr.', category: 'eldercare' },
  { year: 2019, value: 58, label: 'Ældrepleje', unit: 'mia. kr.', category: 'eldercare' },
  { year: 2020, value: 62, label: 'Ældrepleje', unit: 'mia. kr.', category: 'eldercare' },
  { year: 2021, value: 67, label: 'Ældrepleje', unit: 'mia. kr.', category: 'eldercare' },
  { year: 2022, value: 72, label: 'Ældrepleje', unit: 'mia. kr.', category: 'eldercare' },
]

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('TrendLineChart', () => {
  let TrendLineChart: React.ComponentType<{
    data: TimeSeriesDataPoint[]
    width: number
    height: number
    title: string
    unit: string
  }>

  beforeEach(async () => {
    const mod = await import('~/components/charts/TrendLineChart')
    TrendLineChart = mod.TrendLineChart ?? mod.default
  })

  it('renders an SVG element with multi-category data', () => {
    const { container } = render(
      createElement(TrendLineChart, {
        data: sampleData,
        width: 800,
        height: 450,
        title: 'Sundhedsudgifter over tid',
        unit: 'mia. kr.',
      }),
    )

    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
  })

  it('renders the chart title in a visible figcaption', () => {
    render(
      createElement(TrendLineChart, {
        data: sampleData,
        width: 800,
        height: 450,
        title: 'Sundhedsudgifter over tid',
        unit: 'mia. kr.',
      }),
    )

    expect(screen.getByText('Sundhedsudgifter over tid')).toBeInTheDocument()
  })

  it('includes the title in the figure aria-label for accessibility', () => {
    render(
      createElement(TrendLineChart, {
        data: sampleData,
        width: 800,
        height: 450,
        title: 'Sundhedsudgifter over tid',
        unit: 'mia. kr.',
      }),
    )

    const figure = screen.getByRole('figure')
    expect(figure).toHaveAttribute('aria-label')
    expect(figure.getAttribute('aria-label')).toContain('Sundhedsudgifter over tid')
  })

  it('renders one line path per data category', () => {
    const { container } = render(
      createElement(TrendLineChart, {
        data: sampleData,
        width: 800,
        height: 450,
        title: 'Sundhedsudgifter over tid',
        unit: 'mia. kr.',
      }),
    )

    // Two categories: healthcare and eldercare -> 2 line paths
    const paths = container.querySelectorAll('path[data-testid="visx-line-path"]')
    expect(paths.length).toBe(2)
  })

  it('renders legend entries using the label from each data series', () => {
    render(
      createElement(TrendLineChart, {
        data: sampleData,
        width: 800,
        height: 450,
        title: 'Sundhedsudgifter over tid',
        unit: 'mia. kr.',
      }),
    )

    // Legend uses displayName which is the label from the first data point per series
    expect(screen.getByText('Sundhedsudgifter')).toBeInTheDocument()
    expect(screen.getByText('Ældrepleje')).toBeInTheDocument()
  })
})
