import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createElement } from 'react'
import type { WorkforceDataPoint } from '~/lib/data/schemas'

// ---------------------------------------------------------------------------
// Mock visx modules so the chart renders in jsdom
// ---------------------------------------------------------------------------

vi.mock('@visx/scale', () => ({
  scaleLinear: <T,>({ domain, range: r, nice: _n }: { domain?: T[]; range?: number[]; nice?: boolean } = {}) => {
    const scale = ((v: T) => 0) as unknown as Record<string, unknown>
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

// The component uses d3-shape directly (not @visx/shape AreaStack)
// d3-shape is a real dependency and should work in jsdom without mocking,
// but we mock it lightly so tests are deterministic and fast.
vi.mock('d3-shape', () => {
  const mockArea = () => {
    const areaFn = () => 'M0,0 L1,1'
    areaFn.x = () => areaFn
    areaFn.y0 = () => areaFn
    areaFn.y1 = () => areaFn
    areaFn.curve = () => areaFn
    return areaFn
  }

  const mockStack = () => {
    const stackFn = (data: unknown[]) => {
      // Return one series per key with minimal stacked data
      const keys = stackFn._keys ?? []
      return keys.map((key: string) => {
        const series = data.map(() => [0, 0]) as unknown as Array<[number, number]> & { key: string }
        series.key = key
        return series
      })
    }
    stackFn._keys = [] as string[]
    stackFn.keys = (k: string[]) => {
      stackFn._keys = k
      return stackFn
    }
    return stackFn
  }

  return {
    stack: mockStack,
    area: mockArea,
    curveMonotoneX: undefined,
  }
})

// ---------------------------------------------------------------------------
// Sample data
// ---------------------------------------------------------------------------

const sampleData: WorkforceDataPoint[] = [
  { year: 2018, employed: 2850000, unemployed: 105000, retired: 1100000, students: 320000, other: 225000, total: 4600000 },
  { year: 2019, employed: 2870000, unemployed: 98000, retired: 1120000, students: 325000, other: 220000, total: 4633000 },
  { year: 2020, employed: 2790000, unemployed: 140000, retired: 1140000, students: 335000, other: 228000, total: 4633000 },
  { year: 2021, employed: 2830000, unemployed: 120000, retired: 1160000, students: 330000, other: 225000, total: 4665000 },
  { year: 2022, employed: 2880000, unemployed: 95000, retired: 1180000, students: 328000, other: 222000, total: 4705000 },
]

// The five Danish legend labels the component should render
const EXPECTED_LABELS = [
  'Beskæftigede',
  'Arbejdsløse',
  'Pensionerede',
  'Studerende',
  'Øvrige',
]

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('StackedAreaChart', () => {
  let StackedAreaChart: React.ComponentType<{
    data: WorkforceDataPoint[]
    width: number
    height: number
  }>

  beforeEach(async () => {
    const mod = await import('~/components/charts/StackedAreaChart')
    StackedAreaChart = mod.StackedAreaChart ?? mod.default
  })

  it('renders an SVG element when given workforce data', () => {
    const { container } = render(
      createElement(StackedAreaChart, {
        data: sampleData,
        width: 800,
        height: 450,
      }),
    )

    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
  })

  it('renders legend entries for all five workforce categories with Danish labels', () => {
    render(
      createElement(StackedAreaChart, {
        data: sampleData,
        width: 800,
        height: 450,
      }),
    )

    for (const label of EXPECTED_LABELS) {
      expect(
        screen.getByText(label),
        `Expected legend entry "${label}" to be rendered`,
      ).toBeInTheDocument()
    }
  })

  it('wraps the chart in a figure with an accessible aria-label', () => {
    render(
      createElement(StackedAreaChart, {
        data: sampleData,
        width: 800,
        height: 450,
      }),
    )

    const figure = screen.getByRole('figure')
    expect(figure).toBeInTheDocument()
    expect(figure).toHaveAttribute('aria-label')
    expect(figure.getAttribute('aria-label')!.length).toBeGreaterThan(0)
  })

  it('renders stacked area paths inside the SVG', () => {
    const { container } = render(
      createElement(StackedAreaChart, {
        data: sampleData,
        width: 800,
        height: 450,
      }),
    )

    // The component should render one <path> per workforce category (5 total)
    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()

    const paths = svg!.querySelectorAll('path')
    expect(paths.length).toBe(5)
  })
})
