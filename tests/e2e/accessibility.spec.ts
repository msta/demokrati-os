import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// =============================================================================
// Accessibility Audit — End-to-End Tests
//
// These tests validate WCAG 2.1 AA compliance across all routes using
// axe-core. They are marked as .skip because they require a running dev
// server. Start the server with `npm run dev` before removing .skip, or
// run via `npm run test:a11y` which uses the webServer config in
// playwright.config.ts to start the server automatically.
//
// Run with: npx playwright test tests/e2e/accessibility.spec.ts
// =============================================================================

// ---------------------------------------------------------------------------
// Helper: wait for page to be ready before running axe analysis
// ---------------------------------------------------------------------------
async function waitForPageReady(page: import('@playwright/test').Page) {
  await page.waitForSelector('#main-content', { state: 'attached', timeout: 10_000 })
  // Allow any animations or lazy-loaded content to settle
  await page.waitForLoadState('networkidle')
}

// ---------------------------------------------------------------------------
// WCAG 2.1 AA compliance checks on all routes
// ---------------------------------------------------------------------------
test.describe('WCAG 2.1 AA Compliance', () => {
  const routes = [
    { path: '/', name: 'Landing page' },
    { path: '/emner', name: 'Topics listing' },
    { path: '/emner/demografisk-udvikling', name: 'Topic detail page' },
    { path: '/politikere', name: 'Politicians listing' },
    { path: '/om', name: 'About page' },
  ]

  for (const route of routes) {
    test.skip(
      `${route.name} (${route.path}) has no WCAG 2.1 AA violations`,
      async ({ page }) => {
        await page.goto(route.path)
        await waitForPageReady(page)

        const accessibilityScanResults = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()

        expect(
          accessibilityScanResults.violations,
          `Expected no accessibility violations on ${route.path}, but found:\n${formatViolations(accessibilityScanResults.violations)}`,
        ).toEqual([])
      },
    )
  }
})

// ---------------------------------------------------------------------------
// Skip-to-content link
// ---------------------------------------------------------------------------
test.describe('Skip-to-content link', () => {
  test.skip(
    'becomes visible on focus and navigates to #main-content',
    async ({ page }) => {
      await page.goto('/')
      await waitForPageReady(page)

      // Press Tab to move focus to the first focusable element (skip link)
      await page.keyboard.press('Tab')

      // The skip-to-content link should become visible when focused
      const skipLink = page.locator('a[href="#main-content"]')
      await expect(skipLink).toBeFocused()
      await expect(skipLink).toBeVisible()

      // Activate the skip link
      await page.keyboard.press('Enter')

      // Focus should now be on or inside #main-content
      const mainContent = page.locator('#main-content')
      await expect(mainContent).toBeVisible()

      // Verify the URL hash updated
      const url = page.url()
      expect(url).toContain('#main-content')
    },
  )
})

// ---------------------------------------------------------------------------
// Image alt text
// ---------------------------------------------------------------------------
test.describe('All images have alt text', () => {
  const routes = [
    { path: '/', name: 'Landing page' },
    { path: '/emner', name: 'Topics listing' },
    { path: '/emner/demografisk-udvikling', name: 'Topic detail page' },
    { path: '/politikere', name: 'Politicians listing' },
    { path: '/om', name: 'About page' },
  ]

  for (const route of routes) {
    test.skip(
      `${route.name} (${route.path}) — all images have alt attributes`,
      async ({ page }) => {
        await page.goto(route.path)
        await waitForPageReady(page)

        // Find all img elements on the page
        const images = page.locator('img')
        const imageCount = await images.count()

        for (let i = 0; i < imageCount; i++) {
          const img = images.nth(i)
          const alt = await img.getAttribute('alt')
          const src = await img.getAttribute('src')

          // Every img must have an alt attribute (can be empty string for decorative images)
          expect(
            alt,
            `Image with src="${src}" is missing an alt attribute`,
          ).not.toBeNull()
        }

        // Also check that no role="img" elements are missing accessible names
        const roleImages = page.locator('[role="img"]')
        const roleImageCount = await roleImages.count()

        for (let i = 0; i < roleImageCount; i++) {
          const el = roleImages.nth(i)
          const ariaLabel = await el.getAttribute('aria-label')
          const ariaLabelledBy = await el.getAttribute('aria-labelledby')

          expect(
            ariaLabel || ariaLabelledBy,
            `Element with role="img" at index ${i} is missing aria-label or aria-labelledby`,
          ).toBeTruthy()
        }
      },
    )
  }
})

// ---------------------------------------------------------------------------
// Heading hierarchy
// ---------------------------------------------------------------------------
test.describe('Heading hierarchy is correct', () => {
  const routes = [
    { path: '/', name: 'Landing page' },
    { path: '/emner', name: 'Topics listing' },
    { path: '/emner/demografisk-udvikling', name: 'Topic detail page' },
    { path: '/politikere', name: 'Politicians listing' },
    { path: '/om', name: 'About page' },
  ]

  for (const route of routes) {
    test.skip(
      `${route.name} (${route.path}) — no skipped heading levels`,
      async ({ page }) => {
        await page.goto(route.path)
        await waitForPageReady(page)

        // Extract all heading levels in document order
        const headingLevels = await page.evaluate(() => {
          const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6')
          return Array.from(headings).map((h) => {
            const level = parseInt(h.tagName.charAt(1), 10)
            return { level, text: h.textContent?.trim() ?? '' }
          })
        })

        // There should be at least one heading on every page
        expect(
          headingLevels.length,
          `Expected at least one heading on ${route.path}`,
        ).toBeGreaterThan(0)

        // The first heading should be h1
        expect(
          headingLevels[0].level,
          `First heading on ${route.path} should be h1, got h${headingLevels[0].level} ("${headingLevels[0].text}")`,
        ).toBe(1)

        // There should be exactly one h1
        const h1Count = headingLevels.filter((h) => h.level === 1).length
        expect(
          h1Count,
          `Expected exactly one h1 on ${route.path}, found ${h1Count}`,
        ).toBe(1)

        // No heading should skip more than one level (e.g., h2 -> h4 is invalid)
        for (let i = 1; i < headingLevels.length; i++) {
          const current = headingLevels[i]
          const previous = headingLevels[i - 1]

          // Going deeper: must not skip levels (h2 -> h4 is bad, h2 -> h3 is fine)
          if (current.level > previous.level) {
            const gap = current.level - previous.level
            expect(
              gap,
              `Heading level skipped on ${route.path}: h${previous.level} ("${previous.text}") followed by h${current.level} ("${current.text}")`,
            ).toBeLessThanOrEqual(1)
          }
          // Going shallower is always valid (h4 -> h2 is fine)
        }
      },
    )
  }
})

// ---------------------------------------------------------------------------
// Keyboard accessibility for interactive elements
// ---------------------------------------------------------------------------
test.describe('Interactive elements are keyboard accessible', () => {
  test.skip(
    'all interactive elements can receive keyboard focus',
    async ({ page }) => {
      await page.goto('/')
      await waitForPageReady(page)

      // Collect all interactive elements that should be focusable
      const interactiveSelectors = [
        'a[href]',
        'button',
        'input',
        'select',
        'textarea',
        '[role="button"]',
        '[role="link"]',
        '[role="tab"]',
        '[role="menuitem"]',
        '[role="combobox"]',
      ].join(', ')

      const interactiveElements = page.locator(interactiveSelectors)
      const count = await interactiveElements.count()

      expect(
        count,
        'Expected at least one interactive element on the landing page',
      ).toBeGreaterThan(0)

      for (let i = 0; i < count; i++) {
        const el = interactiveElements.nth(i)

        // Check that the element is not hidden
        const isVisible = await el.isVisible()
        if (!isVisible) continue

        // Verify the element is not removed from tab order with a negative tabindex
        // (tabindex="-1" is valid for programmatic focus, but elements that appear
        // interactive should generally be reachable via Tab)
        const tabindex = await el.getAttribute('tabindex')
        const tagName = await el.evaluate((node) => node.tagName.toLowerCase())
        const role = await el.getAttribute('role')

        // Native interactive elements should not have tabindex="-1" unless
        // they are intentionally managed via arrow keys (e.g., roving tabindex)
        if (tabindex === '-1') {
          const isInComposite = await el.evaluate((node) => {
            const parent = node.closest(
              '[role="tablist"], [role="menu"], [role="toolbar"], [role="listbox"], [role="radiogroup"]',
            )
            return parent !== null
          })

          // Only flag non-composite elements with tabindex="-1"
          if (!isInComposite) {
            expect(
              tabindex,
              `Visible ${tagName}${role ? `[role="${role}"]` : ''} has tabindex="-1" and is not inside a composite widget — it may not be keyboard accessible`,
            ).not.toBe('-1')
          }
        }
      }
    },
  )

  test.skip(
    'navigation links are reachable via Tab key',
    async ({ page }) => {
      await page.goto('/')
      await waitForPageReady(page)

      // Collect the href values of all visible nav links
      const navLinks = page.locator('nav a[href]')
      const navLinkCount = await navLinks.count()

      expect(
        navLinkCount,
        'Expected at least one navigation link',
      ).toBeGreaterThan(0)

      // Tab through the page and verify nav links receive focus
      const focusedHrefs: string[] = []
      const maxTabs = 50 // safety limit

      for (let t = 0; t < maxTabs; t++) {
        await page.keyboard.press('Tab')

        const focusedHref = await page.evaluate(() => {
          const el = document.activeElement
          return el?.tagName === 'A' ? (el as HTMLAnchorElement).getAttribute('href') : null
        })

        if (focusedHref) {
          focusedHrefs.push(focusedHref)
        }
      }

      // At least some of the navigation links should have received focus
      const navHrefs: string[] = []
      for (let i = 0; i < navLinkCount; i++) {
        const href = await navLinks.nth(i).getAttribute('href')
        if (href) navHrefs.push(href)
      }

      const reachedNavLinks = navHrefs.filter((href) =>
        focusedHrefs.includes(href),
      )

      expect(
        reachedNavLinks.length,
        `Expected Tab key to reach navigation links. Nav links: ${navHrefs.join(', ')}. Focused links: ${focusedHrefs.join(', ')}`,
      ).toBeGreaterThan(0)
    },
  )
})

// ---------------------------------------------------------------------------
// Color contrast
// ---------------------------------------------------------------------------
test.describe('Color contrast meets WCAG AA standards', () => {
  const routes = [
    { path: '/', name: 'Landing page' },
    { path: '/emner', name: 'Topics listing' },
    { path: '/emner/demografisk-udvikling', name: 'Topic detail page' },
    { path: '/politikere', name: 'Politicians listing' },
    { path: '/om', name: 'About page' },
  ]

  for (const route of routes) {
    test.skip(
      `${route.name} (${route.path}) — color contrast is sufficient`,
      async ({ page }) => {
        await page.goto(route.path)
        await waitForPageReady(page)

        // Run axe with only the color-contrast rule enabled
        const contrastResults = await new AxeBuilder({ page })
          .withRules(['color-contrast'])
          .analyze()

        expect(
          contrastResults.violations,
          `Color contrast violations on ${route.path}:\n${formatViolations(contrastResults.violations)}`,
        ).toEqual([])
      },
    )
  }
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Formats axe violation results into a readable string for assertion messages.
 */
function formatViolations(violations: import('axe-core').Result[]): string {
  if (violations.length === 0) return '(none)'

  return violations
    .map((v) => {
      const nodes = v.nodes
        .slice(0, 3)
        .map((n) => `    - ${n.html}`)
        .join('\n')
      const moreCount = v.nodes.length > 3 ? `\n    ... and ${v.nodes.length - 3} more` : ''
      return `  [${v.impact}] ${v.id}: ${v.description}\n    Help: ${v.helpUrl}\n    Affected nodes:\n${nodes}${moreCount}`
    })
    .join('\n\n')
}
