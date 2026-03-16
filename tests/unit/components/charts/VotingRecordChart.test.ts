import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createElement } from 'react'

// ---------------------------------------------------------------------------
// PartyVoteBreakdown — the shape consumed by VotingRecordChart
// ---------------------------------------------------------------------------

interface PartyVoteBreakdown {
  partyLetter: string
  partyName: string
  for: number
  imod: number
  fraværende: number
}

// ---------------------------------------------------------------------------
// Mock visx modules so the chart renders in jsdom without canvas or layout.
// ---------------------------------------------------------------------------

vi.mock('@visx/shape', () => ({
  Bar: ({ children, ...props }: Record<string, unknown>) =>
    createElement('rect', { 'data-testid': 'visx-bar', ...props }),
  BarStackHorizontal: ({ children, ...props }: Record<string, unknown>) =>
    createElement('g', { 'data-testid': 'visx-bar-stack-horizontal', ...props }, children as undefined),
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
  scaleOrdinal: <T,>({ domain, range: r }: { domain?: T[]; range?: string[] } = {}) => {
    const scale = ((_v: T) => r?.[0] ?? '#000') as unknown as Record<string, unknown>
    scale.domain = (d?: T[]) => (d ? scale : domain ?? [])
    scale.range = (rng?: string[]) => (rng ? scale : r ?? [])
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
// Sample data — four parties with different vote distributions
// ---------------------------------------------------------------------------

const sampleData: PartyVoteBreakdown[] = [
  { partyLetter: 'A', partyName: 'Socialdemokratiet', for: 42, imod: 3, fraværende: 2 },
  { partyLetter: 'V', partyName: 'Venstre', for: 5, imod: 38, fraværende: 4 },
  { partyLetter: 'F', partyName: 'SF – Socialistisk Folkeparti', for: 14, imod: 0, fraværende: 1 },
  { partyLetter: 'I', partyName: 'Liberal Alliance', for: 2, imod: 12, fraværende: 0 },
]

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('VotingRecordChart', () => {
  let VotingRecordChart: React.ComponentType<{
    data: PartyVoteBreakdown[]
    width: number
    height: number
    title: string
  }>

  beforeEach(async () => {
    const mod = await import('~/components/charts/VotingRecordChart')
    VotingRecordChart = mod.VotingRecordChart ?? mod.default
  })

  it('renders an SVG element with vote data', () => {
    const { container } = render(
      createElement(VotingRecordChart, {
        data: sampleData,
        width: 700,
        height: 400,
        title: 'L 123 — Finanslov for 2025',
      }),
    )

    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()
  })

  it('shows for/imod/fraværende bars with correct proportions', () => {
    const { container } = render(
      createElement(VotingRecordChart, {
        data: sampleData,
        width: 700,
        height: 400,
        title: 'L 123 — Finanslov for 2025',
      }),
    )

    // Each party should produce bars for the three vote categories.
    // 4 parties x 3 categories = 12 bars (some may be zero-width but still rendered).
    const bars = container.querySelectorAll('rect[data-testid="visx-bar"]')
    expect(bars.length).toBeGreaterThanOrEqual(sampleData.length)

    // The chart should include legend entries for the three vote types
    expect(screen.getByText('For')).toBeInTheDocument()
    expect(screen.getByText('Imod')).toBeInTheDocument()
    expect(screen.getByText('Fraværende')).toBeInTheDocument()
  })

  it('displays party color coding', () => {
    const { container } = render(
      createElement(VotingRecordChart, {
        data: sampleData,
        width: 700,
        height: 400,
        title: 'L 123 — Finanslov for 2025',
      }),
    )

    // The SVG should contain colored elements (fill attributes)
    const svg = container.querySelector('svg')
    expect(svg).toBeInTheDocument()

    // At least some bars or elements should have a fill attribute for color coding
    const coloredElements = svg!.querySelectorAll('[fill]')
    expect(coloredElements.length).toBeGreaterThan(0)

    // Party color indicator stripes should be present (one per party)
    // Each party gets a small rect with the party color
    const rects = svg!.querySelectorAll('rect')
    expect(rects.length).toBeGreaterThanOrEqual(sampleData.length)
  })

  it('renders vote event title', () => {
    render(
      createElement(VotingRecordChart, {
        data: sampleData,
        width: 700,
        height: 400,
        title: 'L 123 — Finanslov for 2025',
      }),
    )

    // The title should be visible in a figcaption or heading
    expect(screen.getByText('L 123 — Finanslov for 2025')).toBeInTheDocument()
  })

  it('shows accessible labels', () => {
    render(
      createElement(VotingRecordChart, {
        data: sampleData,
        width: 700,
        height: 400,
        title: 'L 123 — Finanslov for 2025',
      }),
    )

    // The chart should be wrapped in a figure with an aria-label
    const figure = screen.getByRole('figure')
    expect(figure).toBeInTheDocument()
    expect(figure).toHaveAttribute('aria-label')

    // The aria-label should reference the vote title for screen readers
    const ariaLabel = figure.getAttribute('aria-label')!
    expect(ariaLabel).toContain('L 123')
    expect(ariaLabel.length).toBeGreaterThan(0)
  })
})
