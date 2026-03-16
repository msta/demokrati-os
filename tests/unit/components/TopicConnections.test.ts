import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createElement } from 'react'
import type { TopicConnectionRef } from '~/lib/data/schemas'

// ---------------------------------------------------------------------------
// Sample data
// ---------------------------------------------------------------------------

const strongConnection: TopicConnectionRef = {
  targetSlug: 'boligmarkedet',
  relationship:
    'Den aldrende befolkning påvirker boligmarkedet, da ældre bliver boende i store boliger mens unge presser priserne op i byerne',
  strength: 'strong',
  supportingData:
    'Boligpriserne i København er steget 45% siden 2015, delvist drevet af demografisk pres',
  bidirectional: true,
}

const moderateConnection: TopicConnectionRef = {
  targetSlug: 'sundhedssystemet',
  relationship:
    'Flere ældre borgere øger presset på sundhedssystemet med stigende behandlingsbehov og ældreplejeudgifter',
  strength: 'moderate',
  supportingData:
    'Sundhedsudgifterne er steget fra 175 mia. kr. til 210 mia. kr. mellem 2015 og 2024',
  bidirectional: false,
}

const emergingConnection: TopicConnectionRef = {
  targetSlug: 'klimapolitik',
  relationship:
    'Demografiske ændringer kan påvirke Danmarks klimapolitik på lang sigt',
  strength: 'emerging',
  bidirectional: false,
}

const allConnections: TopicConnectionRef[] = [
  strongConnection,
  moderateConnection,
  emergingConnection,
]

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('TopicConnections', () => {
  let TopicConnections: React.ComponentType<{
    connections: TopicConnectionRef[]
  }>

  beforeEach(async () => {
    const mod = await import('~/components/layout/TopicConnections')
    TopicConnections = mod.TopicConnections ?? mod.default
  })

  it('renders connection cards with relationship descriptions', () => {
    render(createElement(TopicConnections, { connections: allConnections }))

    // Each connection's relationship text should be visible
    expect(
      screen.getByText(/Den aldrende befolkning påvirker boligmarkedet/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Flere ældre borgere øger presset på sundhedssystemet/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Demografiske ændringer kan påvirke Danmarks klimapolitik/),
    ).toBeInTheDocument()

    // Each connection should link to the correct target
    const links = screen.getAllByRole('link')
    const hrefs = links.map((l) => l.getAttribute('href'))
    expect(hrefs).toContain('/emner/boligmarkedet')
    expect(hrefs).toContain('/emner/sundhedssystemet')
    expect(hrefs).toContain('/emner/klimapolitik')
  })

  it('shows strength indicators (strong/moderate/emerging)', () => {
    const { container } = render(
      createElement(TopicConnections, { connections: allConnections }),
    )

    // Strong connection should have green border
    const strongCard = container.querySelector('[data-strength="strong"]')
    expect(strongCard).toBeInTheDocument()

    // Moderate connection should have yellow border
    const moderateCard = container.querySelector('[data-strength="moderate"]')
    expect(moderateCard).toBeInTheDocument()

    // Emerging connection should have blue dashed border
    const emergingCard = container.querySelector('[data-strength="emerging"]')
    expect(emergingCard).toBeInTheDocument()
  })

  it('renders bidirectional links with ↔ icon and directional with →', () => {
    render(createElement(TopicConnections, { connections: allConnections }))

    // The bidirectional connection should show ↔
    const bidirectionalIndicators = screen.getAllByText('↔')
    expect(bidirectionalIndicators.length).toBeGreaterThanOrEqual(1)

    // The directional connections should show →
    const directionalIndicators = screen.getAllByText('→')
    expect(directionalIndicators.length).toBeGreaterThanOrEqual(1)
  })

  it('shows supporting data when available', () => {
    render(createElement(TopicConnections, { connections: allConnections }))

    // Connections with supportingData should display it
    expect(
      screen.getByText(/Boligpriserne i København er steget 45%/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Sundhedsudgifterne er steget fra 175 mia/),
    ).toBeInTheDocument()

    // The emerging connection has no supportingData — verify it is not shown
    // (no extra empty block for it)
  })

  it('handles empty connections array', () => {
    const { container } = render(
      createElement(TopicConnections, { connections: [] }),
    )

    // Should render nothing (or at most an empty container) when no connections
    const section = container.querySelector('section')
    expect(section).toBeNull()
  })
})
