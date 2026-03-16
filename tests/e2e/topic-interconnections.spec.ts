import { test, expect } from '@playwright/test'

// =============================================================================
// US3: Topic Interconnections — End-to-End Tests
//
// These tests validate the acceptance scenarios for User Story 3.
// They are marked as .skip because the routes and components are not yet
// fully wired up. Remove .skip as each feature becomes available.
// =============================================================================

test.describe('US3: Topic Interconnections', () => {
  test.skip(
    'AC1: See related topic connections on topic page',
    async ({ page }) => {
      // Given I visit a topic page that has connections
      await page.goto('/emner/demografisk-udvikling')

      // Then I should see a connections section
      const connectionsSection = page.locator(
        'section[aria-label="Forbundne emner"]',
      )
      await expect(connectionsSection).toBeVisible()

      // And it should contain connection cards
      const connectionCards = connectionsSection.locator('a[href*="/emner/"]')
      const cardCount = await connectionCards.count()
      expect(cardCount).toBeGreaterThan(0)

      // Each card should display a relationship description
      const relationshipText = connectionsSection.locator('p')
      const textCount = await relationshipText.count()
      expect(textCount).toBeGreaterThan(0)
    },
  )

  test.skip(
    'AC2: Navigate to connected topic',
    async ({ page }) => {
      // Given I am viewing the demographic topic with connections
      await page.goto('/emner/demografisk-udvikling')

      // When I click on a connected topic link (e.g. boligmarkedet)
      const connectionLink = page.locator(
        'section[aria-label="Forbundne emner"] a[href*="/emner/boligmarkedet"]',
      )
      await expect(connectionLink).toBeVisible()
      await connectionLink.click()

      // Then I navigate to the connected topic page
      await expect(page).toHaveURL('/emner/boligmarkedet')

      // And the connected topic page should display its title
      const heading = page.getByRole('heading', {
        name: /boligmarkedet/i,
      })
      await expect(heading).toBeVisible()
    },
  )

  test.skip(
    'AC3: Verify breadcrumb trail',
    async ({ page }) => {
      // Given I am viewing a topic detail page
      await page.goto('/emner/demografisk-udvikling')

      // Then I should see a breadcrumb navigation
      const breadcrumbNav = page.locator('nav[aria-label="Sti"]')
      await expect(breadcrumbNav).toBeVisible()

      // The breadcrumb should contain a link back to Emner
      const emnerLink = breadcrumbNav.getByRole('link', { name: /emner/i })
      await expect(emnerLink).toBeVisible()

      // And the current topic title as plain text
      await expect(breadcrumbNav).toContainText(/demografisk/i)
    },
  )

  test.skip(
    'AC4: See connection explanation text',
    async ({ page }) => {
      // Given I am viewing a topic with connections
      await page.goto('/emner/demografisk-udvikling')

      // Then I should see explanatory relationship text for each connection
      const connectionsSection = page.locator(
        'section[aria-label="Forbundne emner"]',
      )
      await expect(connectionsSection).toBeVisible()

      // The relationship description should explain the connection
      await expect(connectionsSection).toContainText(
        /påvirker|øger|forbundet/i,
      )

      // Supporting data should also be visible when present
      await expect(connectionsSection).toContainText(/steget|mia|%/i)
    },
  )

  test.skip(
    'AC5: Verify bidirectional connections',
    async ({ page }) => {
      // Given I visit the demographic topic
      await page.goto('/emner/demografisk-udvikling')

      // I should see a bidirectional indicator (↔) for mutual connections
      const connectionsSection = page.locator(
        'section[aria-label="Forbundne emner"]',
      )
      await expect(connectionsSection).toBeVisible()

      const bidirectionalIndicator = connectionsSection.getByText('↔')
      await expect(bidirectionalIndicator).toBeVisible()

      // When I navigate to the connected topic
      const connectionLink = connectionsSection
        .locator('a[href*="/emner/"]')
        .first()
      await connectionLink.click()

      // Then the connected topic should also show a connection back
      const reverseConnectionsSection = page.locator(
        'section[aria-label="Forbundne emner"]',
      )
      const reverseLinks = reverseConnectionsSection.locator(
        'a[href*="/emner/demografisk-udvikling"]',
      )
      const reverseLinkCount = await reverseLinks.count()
      expect(reverseLinkCount).toBeGreaterThan(0)
    },
  )
})
