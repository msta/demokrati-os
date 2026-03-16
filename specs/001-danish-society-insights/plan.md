# Implementation Plan: Danish Society Insights Platform

**Branch**: `001-danish-society-insights` | **Date**: 2026-03-15 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-danish-society-insights/spec.md`

## Summary

Build a beautiful, intuitive web application for exploring Danish societal topics (starting with "The Demographic Shift") through interactive data visualizations and political accountability tracking. The platform uses TanStack Start for full-stack React with SSR, deployed to Vercel, with Visx for accessible SVG-based data visualizations. Content is managed as structured data files in the repository, with data sourced from Statistics Denmark (StatBank API) and the Danish Parliament (ODA API).

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode)
**Primary Dependencies**: TanStack Start (React, TanStack Router), Visx (data visualization), Framer Motion (animations), Tailwind CSS 4 (styling)
**Storage**: File-based content (JSON data files + MDX narratives in repository); external APIs for live data (DST StatBank, Folketinget ODA)
**Testing**: Vitest (unit + integration), Playwright (E2E), axe-core (accessibility)
**Target Platform**: Modern browsers (Chrome, Firefox, Safari, Edge — last 2 versions), mobile-responsive
**Project Type**: Web application (full-stack SSR via TanStack Start)
**Performance Goals**: FCP < 1.5s, TTI < 3.5s, visualization interactive < 2s, 60fps UI rendering
**Constraints**: < 200KB initial JS bundle (gzipped), WCAG 2.1 AA compliance, Danish language primary
**Scale/Scope**: 1,000 concurrent users during elections, 3-5 initial topics, ~10 visualization types

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. Code Quality Standards — PASS

- **Clarity over cleverness**: TanStack's file-based routing provides self-documenting structure. TypeScript strict mode enforces type safety. Component naming follows domain language (TopicPage, PopulationPyramid, VotingRecord).
- **Error handling**: TanStack Router error boundaries per route. Server functions return typed error states. External API calls wrapped with retry + fallback.
- **Security by default**: No user input stored (read-only public data). XSS mitigated by React's JSX escaping. External API responses validated with Zod schemas. No secrets in client bundle.
- **Code review**: GitHub PR workflow. Branch protection on `main`.
- **Consistent style**: Biome for formatting + linting. Tailwind CSS for consistent styling. Enforced via CI.

### II. Test-First Development — PASS

- **TDD workflow**: Vitest for unit tests (data transformations, API parsing), Playwright for E2E acceptance scenarios (matching spec's Given-When-Then).
- **Test coverage**: Unit tests for all data transformation functions, API response parsing, and visualization data mapping. Integration tests for server functions. E2E tests for each user story's acceptance scenarios.
- **Independent tests**: Vitest runs tests in isolation. Playwright tests use fresh browser contexts.
- **Fast tests**: Unit tests target < 5s total. E2E tests separated into own CI step.
- **Quality gates**: All tests must pass in CI before merge.

### III. User Experience Consistency — PASS

- **Design system**: Tailwind CSS with custom design tokens. Reusable chart component library built on Visx. Enhanced with Impeccable Skills for distinctive, polished design.
- **Accessibility**: Visx produces SVG with full ARIA control. Accessible chart wrapper with keyboard navigation, screen reader support, visually hidden data tables. axe-core automated checks in CI.
- **Responsive**: Mobile-first Tailwind breakpoints. Responsive chart containers via `@visx/responsive`. Touch-friendly interactions.
- **Error states**: Loading skeletons for async data. Descriptive error messages with retry options. Data freshness timestamps.
- **Consistent terminology**: Danish language glossary for UI labels. Consistent chart labeling patterns.

### IV. Performance Requirements — PASS

- **Web pages**: SSR via TanStack Start ensures fast FCP. Route-based code splitting. Visualization components lazy-loaded.
- **Visualization loading**: Visx bundle ~15KB gzipped (tree-shakeable). Data pre-fetched in route loaders via server functions.
- **Network**: Static assets served via Vercel CDN. API responses cached with stale-while-revalidate. JSON data files pre-built at deploy time.
- **Scalability**: Vercel serverless scales automatically. Static content cacheable. External API calls cached server-side.

## Project Structure

### Documentation (this feature)

```text
specs/001-danish-society-insights/
├── plan.md              # This file
├── research.md          # Phase 0: Technology and data source research
├── data-model.md        # Phase 1: Entity definitions and relationships
├── quickstart.md        # Phase 1: Developer setup guide
├── contracts/           # Phase 1: Route and API contracts
│   ├── routes.md        # Application route structure
│   └── data-sources.md  # External API integration contracts
└── tasks.md             # Phase 2 output (/speckit.tasks command)
```

### Source Code (repository root)

```text
app/
├── routes/
│   ├── __root.tsx              # Root layout (nav, footer, metadata)
│   ├── index.tsx               # Landing page with topic overview
│   ├── emner/                  # Topics section (emner = topics in Danish)
│   │   ├── index.tsx           # Topic listing
│   │   └── $topicSlug.tsx      # Individual topic page with visualizations
│   ├── politikere/             # Politicians section
│   │   ├── index.tsx           # Politician listing/search
│   │   └── $politicianId.tsx   # Individual politician profile
│   └── om.tsx                  # About page
├── components/
│   ├── charts/
│   │   ├── primitives/         # Reusable visx building blocks
│   │   │   ├── AccessibleChart.tsx   # a11y wrapper (keyboard nav, sr, data table)
│   │   │   ├── ChartAxis.tsx         # Styled axis with Danish number formatting
│   │   │   ├── ChartTooltip.tsx      # Rich tooltip with framer-motion
│   │   │   └── ChartLegend.tsx       # Accessible legend component
│   │   ├── PopulationPyramid.tsx
│   │   ├── TrendLineChart.tsx
│   │   ├── StackedAreaChart.tsx
│   │   ├── VotingRecordChart.tsx
│   │   └── DenmarkMap.tsx
│   ├── layout/
│   │   ├── Navigation.tsx
│   │   ├── Footer.tsx
│   │   └── TopicCard.tsx
│   └── ui/                     # Shared UI primitives
│       ├── DataSourceCitation.tsx
│       ├── LoadingSkeleton.tsx
│       └── ShareButton.tsx
├── lib/
│   ├── data/
│   │   ├── dst-client.ts       # Statistics Denmark API client
│   │   ├── oda-client.ts       # Parliament ODA API client
│   │   └── schemas.ts          # Zod validation schemas for API responses
│   ├── content/
│   │   └── topics.ts           # Topic content loader (reads from content/)
│   └── utils/
│       ├── formatting.ts       # Danish number/date formatting
│       └── chart-helpers.ts    # Data transformation for visualizations
├── client.tsx                  # Client entry point
├── router.tsx                  # Router configuration
└── routeTree.gen.ts            # Auto-generated route tree

content/
├── topics/
│   ├── demografisk-udvikling/  # Demographic shift topic
│   │   ├── index.mdx           # Topic narrative and context
│   │   ├── data/               # Pre-processed data files
│   │   │   ├── population-by-age.json
│   │   │   ├── workforce-composition.json
│   │   │   ├── healthcare-costs.json
│   │   │   └── housing-prices.json
│   │   └── meta.json           # Topic metadata (title, connections, sources)
│   └── [future-topics]/
└── politicians/
    └── parties.json            # Party metadata and colors

tests/
├── unit/
│   ├── lib/                    # Data transformation tests
│   └── components/charts/      # Chart rendering tests
├── integration/
│   └── api/                    # Server function tests
└── e2e/
    ├── topic-exploration.spec.ts
    ├── political-accountability.spec.ts
    └── accessibility.spec.ts

app.config.ts                   # TanStack Start config (Vercel preset)
tailwind.config.ts              # Tailwind with custom design tokens
tsconfig.json
package.json
vercel.json                     # Vercel deployment config
```

**Structure Decision**: Single-project TanStack Start application. No separate backend — server functions handle API calls to external data sources (DST, ODA). Content managed as files in `content/` directory within the repository. This keeps the architecture simple and leverages Vercel's edge network for static content delivery.

## Complexity Tracking

> No constitution violations identified. All principles pass.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| *None* | — | — |
