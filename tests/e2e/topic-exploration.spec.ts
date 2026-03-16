import { test, expect } from '@playwright/test'

// =============================================================================
// US1: View Demographic Insights — End-to-End Tests
//
// These tests validate the five acceptance scenarios for User Story 1.
// They are marked as .skip because the routes and components are not yet
// wired up. Remove .skip as each route becomes available.
// =============================================================================

test.describe('US1: View Demographic Insights', () => {
  test.skip(
    'AC1: Select demographic topic and see overview',
    async ({ page }) => {
      // Given I visit the platform
      await page.goto('/')

      // The landing page should have a link or card for the topics section
      const topicsLink = page.getByRole('link', { name: /emner|topics/i })
      await expect(topicsLink).toBeVisible()
      await topicsLink.click()

      // I should arrive at the topics listing page
      await expect(page).toHaveURL('/emner')

      // When I select the "Demographic Shift" topic
      const demographicTopic = page.getByRole('link', {
        name: /demografisk udvikling|demographic/i,
      })
      await expect(demographicTopic).toBeVisible()
      await demographicTopic.click()

      // Then I see a clear overview explaining what the demographic shift is
      await expect(page).toHaveURL('/emner/demografisk-udvikling')

      // Overview section with title and explanatory text should be visible
      const heading = page.getByRole('heading', {
        name: /demografisk udvikling|demographic/i,
      })
      await expect(heading).toBeVisible()

      // There should be descriptive text explaining why the demographic shift matters
      const overview = page.locator('[data-testid="topic-overview"], article, main')
      await expect(overview).toContainText(/befolkning|population/i)
    },
  )

  test.skip(
    'AC2: View workforce visualization with year-by-year breakdown',
    async ({ page }) => {
      // Given I'm viewing the demographic topic
      await page.goto('/emner/demografisk-udvikling')

      // When I explore the workforce visualization
      const workforceSection = page.locator(
        '[data-testid="workforce-chart"], [aria-label*="arbejdsstyrke"], [aria-label*="workforce"]',
      )
      await expect(workforceSection).toBeVisible()

      // Then I can see the percentage of retired vs. active workforce over time
      // The stacked area chart or similar visualization should be rendered
      const svg = workforceSection.locator('svg')
      await expect(svg).toBeVisible()

      // The chart should display legend entries for workforce categories
      const legend = page.locator('[role="list"][aria-label*="Forklaring"], [data-testid="chart-legend"]')
      await expect(legend).toBeVisible()

      // At least retired and employed categories should be visible
      await expect(page.getByText(/pensionist|retired/i)).toBeVisible()
      await expect(page.getByText(/beskæftiget|employed/i)).toBeVisible()
    },
  )

  test.skip(
    'AC3: View healthcare costs with contextual tooltips',
    async ({ page }) => {
      // Given I'm viewing healthcare cost projections
      await page.goto('/emner/demografisk-udvikling')

      const healthcareChart = page.locator(
        '[data-testid="healthcare-chart"], [aria-label*="sundhed"], [aria-label*="healthcare"]',
      )
      await expect(healthcareChart).toBeVisible()

      // When I hover over a data point
      // Find an interactive element within the chart SVG
      const svg = healthcareChart.locator('svg')
      await expect(svg).toBeVisible()

      // Hover over the center of the chart to trigger a tooltip
      const box = await svg.boundingBox()
      expect(box).not.toBeNull()

      await page.mouse.move(
        box!.x + box!.width / 2,
        box!.y + box!.height / 2,
      )

      // Then I see contextual information explaining the numbers in plain language
      const tooltip = page.locator('[role="tooltip"]')
      await expect(tooltip).toBeVisible({ timeout: 3000 })

      // The tooltip should contain human-readable content (not just raw numbers)
      await expect(tooltip).toContainText(/.+/)
    },
  )

  test.skip(
    'AC4: Responsive layout adapts on mobile viewport',
    async ({ page }) => {
      // Given I'm viewing any visualization on a mobile device
      // The mobile-chrome project in playwright.config.ts uses Pixel 5 (393x851)
      await page.setViewportSize({ width: 393, height: 851 })
      await page.goto('/emner/demografisk-udvikling')

      // When I access the page on mobile
      // Then the visualization adapts responsively and remains readable

      // The page heading should still be visible
      const heading = page.getByRole('heading', {
        name: /demografisk udvikling|demographic/i,
      })
      await expect(heading).toBeVisible()

      // Charts should still render SVGs (responsive via ParentSize)
      const charts = page.locator('svg')
      const chartCount = await charts.count()
      expect(chartCount).toBeGreaterThan(0)

      // No horizontal overflow — page width should match viewport
      const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
      expect(bodyWidth).toBeLessThanOrEqual(393 + 1) // allow 1px tolerance

      // Navigation should collapse or adapt for mobile
      const nav = page.locator('nav')
      await expect(nav).toBeVisible()
    },
  )

  test.skip(
    'AC5: Five-minute comprehension flow with interpretive guidance',
    async ({ page }) => {
      // Given I'm a non-expert citizen
      // When I spend 5 minutes on the demographic topic
      await page.goto('/emner/demografisk-udvikling')

      // Then I understand the key implications without needing background in
      // statistics or economics — verified by the presence of interpretive
      // guidance text that the spec requires for each visualization.

      // The page should contain interpretive guidance (explanatory paragraphs
      // that help non-experts understand the data)
      const guidanceElements = page.locator(
        '[data-testid="interpretive-guidance"], [class*="guidance"], [aria-label*="fortolkning"]',
      )
      const guidanceCount = await guidanceElements.count()
      expect(
        guidanceCount,
        'Expected at least one interpretive guidance section on the page',
      ).toBeGreaterThan(0)

      // Each visualization should have a description or guidance block nearby
      const figures = page.locator('figure, [role="figure"]')
      const figureCount = await figures.count()
      expect(figureCount).toBeGreaterThan(0)

      // Verify that figcaption or descriptive text exists for each figure
      for (let i = 0; i < figureCount; i++) {
        const figure = figures.nth(i)
        const caption = figure.locator('figcaption, [data-testid="chart-description"]')
        await expect(caption).toBeVisible()
      }

      // The page should also include a plain-language summary or "key takeaway"
      // section so that non-experts can quickly grasp the main points.
      const keyInsights = page.locator(
        '[data-testid="key-insights"], [data-testid="key-takeaways"], h2:has-text("Vigtigste"), h2:has-text("Hovedpointer")',
      )
      const insightsCount = await keyInsights.count()
      expect(
        insightsCount,
        'Expected a key insights or takeaways section for non-expert comprehension',
      ).toBeGreaterThan(0)
    },
  )
})
