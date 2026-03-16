import { test, expect } from '@playwright/test'

// =============================================================================
// US2: Political Accountability — End-to-End Tests
//
// These tests validate the acceptance scenarios for User Story 2.
// They are marked as .skip because the routes and components are not yet
// wired up. Remove .skip as each route becomes available.
// =============================================================================

test.describe('US2: Political Accountability', () => {
  test.skip(
    'AC1: View political context section on topic page',
    async ({ page }) => {
      // Given I visit a topic page that has political context
      await page.goto('/emner/demografisk-udvikling')

      // Then I should see a heading for the topic
      const heading = page.getByRole('heading', {
        name: /demografisk udvikling|demographic/i,
      })
      await expect(heading).toBeVisible()

      // And there should be a political context section
      const politicalSection = page.locator(
        '[data-testid="political-context"], section:has(h2:has-text("Politisk")), section:has(h2:has-text("Political"))',
      )
      await expect(politicalSection).toBeVisible()

      // The political context should display relevant votes
      const voteCards = politicalSection.locator(
        '[data-testid="vote-card"], [data-testid="vote-reference"]',
      )
      const voteCount = await voteCards.count()
      expect(voteCount).toBeGreaterThan(0)

      // And key politicians related to this topic
      const politicianRefs = politicalSection.locator(
        '[data-testid="politician-ref"], [data-testid="key-politician"]',
      )
      const politicianCount = await politicianRefs.count()
      expect(politicianCount).toBeGreaterThan(0)
    },
  )

  test.skip(
    'AC2: Navigate to politicians listing from nav',
    async ({ page }) => {
      // Given I visit the platform
      await page.goto('/')

      // When I look for navigation to the politicians section
      const politikereLink = page.getByRole('link', {
        name: /politikere|politicians/i,
      })
      await expect(politikereLink).toBeVisible()
      await politikereLink.click()

      // Then I arrive at the politicians listing page
      await expect(page).toHaveURL('/politikere')

      // And I see a list of politicians with their party affiliations
      const politicianCards = page.locator(
        '[data-testid="politician-card"], [role="listitem"]',
      )
      const cardCount = await politicianCards.count()
      expect(cardCount).toBeGreaterThan(0)

      // Each card should display a name and party information
      const firstCard = politicianCards.first()
      await expect(firstCard).toContainText(/.+/)

      // Party letters or names should be visible
      const partyBadges = page.locator(
        '[data-testid="party-badge"], [data-testid="party-letter"]',
      )
      const badgeCount = await partyBadges.count()
      expect(badgeCount).toBeGreaterThan(0)
    },
  )

  test.skip(
    'AC3: Filter politicians by party',
    async ({ page }) => {
      // Given I am on the politicians listing page
      await page.goto('/politikere')

      // I should see a filter or dropdown for party selection
      const partyFilter = page.locator(
        '[data-testid="party-filter"], select[name="party"], [role="combobox"], [aria-label*="parti"]',
      )
      await expect(partyFilter).toBeVisible()

      // Count the total number of politician cards before filtering
      const allCards = page.locator('[data-testid="politician-card"], [role="listitem"]')
      const totalBefore = await allCards.count()
      expect(totalBefore).toBeGreaterThan(0)

      // When I filter by Socialdemokratiet (party A)
      await partyFilter.click()
      const partyOption = page.getByRole('option', {
        name: /socialdemokratiet|^A$/i,
      }).or(page.getByText(/socialdemokratiet/i))
      await partyOption.click()

      // Then only Socialdemokratiet politicians are shown
      const filteredCards = page.locator('[data-testid="politician-card"], [role="listitem"]')
      const totalAfter = await filteredCards.count()
      expect(totalAfter).toBeLessThanOrEqual(totalBefore)
      expect(totalAfter).toBeGreaterThan(0)

      // All visible party badges should show "A" or "Socialdemokratiet"
      const visibleBadges = page.locator(
        '[data-testid="party-badge"], [data-testid="party-letter"]',
      )
      const badgeCount = await visibleBadges.count()
      for (let i = 0; i < badgeCount; i++) {
        const text = await visibleBadges.nth(i).textContent()
        expect(text).toMatch(/A|Socialdemokratiet|S/i)
      }
    },
  )

  test.skip(
    'AC4: View politician detail page with voting history',
    async ({ page }) => {
      // Given I navigate to a specific politician's detail page
      // (using Mette Frederiksen as an example — aktørId may vary)
      await page.goto('/politikere')

      // When I click on a politician card
      const firstCard = page.locator(
        '[data-testid="politician-card"], [role="listitem"]',
      ).first()
      await firstCard.click()

      // Then I arrive at a politician detail page
      await expect(page).toHaveURL(/\/politikere\/\d+/)

      // The page should display the politician's name prominently
      const politicianName = page.getByRole('heading', { level: 1 })
      await expect(politicianName).toBeVisible()

      // The page should show their party affiliation
      const partyInfo = page.locator(
        '[data-testid="party-info"], [data-testid="party-badge"]',
      )
      await expect(partyInfo).toBeVisible()

      // There should be a voting history section
      const votingSection = page.locator(
        '[data-testid="voting-history"], section:has(h2:has-text("Afstemning")), section:has(h2:has-text("Stemme"))',
      )
      await expect(votingSection).toBeVisible()

      // The voting history should contain vote records
      const voteEntries = votingSection.locator(
        '[data-testid="vote-entry"], [data-testid="vote-record"], tr, li',
      )
      const voteCount = await voteEntries.count()
      expect(voteCount).toBeGreaterThan(0)

      // A VotingRecordChart or summary visualization should be present
      const chartOrSummary = page.locator(
        '[data-testid="voting-record-chart"], figure svg, [aria-label*="afstemning"]',
      )
      await expect(chartOrSummary).toBeVisible()
    },
  )

  test.skip(
    'AC5: Navigate from topic political context to politician profile',
    async ({ page }) => {
      // Given I am viewing the political context section on a topic page
      await page.goto('/emner/demografisk-udvikling')

      // I should see key politicians listed in the political context
      const politicianLink = page.locator(
        '[data-testid="political-context"] a[href*="/politikere/"], [data-testid="key-politician"] a',
      ).first()
      await expect(politicianLink).toBeVisible()

      // Capture the politician's name before navigating
      const linkText = await politicianLink.textContent()
      expect(linkText).toBeTruthy()

      // When I click on a politician reference
      await politicianLink.click()

      // Then I navigate to their politician profile page
      await expect(page).toHaveURL(/\/politikere\/\d+/)

      // And the page shows the same politician I clicked on
      const heading = page.getByRole('heading', { level: 1 })
      await expect(heading).toBeVisible()
      const headingText = await heading.textContent()
      expect(headingText).toContain(linkText!.trim())

      // And I can navigate back to the topic page
      const breadcrumb = page.locator(
        'nav[aria-label*="breadcrumb"] a, [data-testid="breadcrumbs"] a',
      )
      const breadcrumbCount = await breadcrumb.count()
      expect(breadcrumbCount).toBeGreaterThan(0)
    },
  )
})
