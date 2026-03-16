# Research: Danish Society Insights Platform

**Branch**: `001-danish-society-insights` | **Date**: 2026-03-15

## R1: Full-Stack Framework — TanStack Start

**Decision**: TanStack Start with Vercel deployment preset

**Rationale**:
- User specified TanStack as the framework. TanStack Start is the full-stack React framework built on TanStack Router.
- SSR-first architecture ensures fast FCP (< 1.5s target) — critical for data-heavy pages.
- File-based routing with type-safe route parameters and loader data.
- Server functions (`createServerFn`) enable secure server-side API calls to DST and ODA without exposing keys or CORS issues.
- Vercel deployment via Nitro preset (`server.preset: 'vercel'`).
- TypeScript-first with end-to-end type safety from routes through data loading.

**Alternatives considered**:
- **TanStack Router (SPA only)**: No SSR, slower initial load for data-heavy visualizations. Rejected for performance.
- **Next.js**: Mature SSR but user specifically requested TanStack ecosystem.
- **Remix**: Good SSR but user specifically requested TanStack ecosystem.

**Key configuration**:
```ts
// app.config.ts
import { defineConfig } from '@tanstack/react-start/config'

export default defineConfig({
  server: {
    preset: 'vercel',
  },
})
```

**Project setup**:
```bash
npx create-start@latest demokrati-os
```

**Routing structure**:
- `__root.tsx` — Root layout
- `$param.tsx` — Dynamic route segments
- `index.tsx` — Index routes
- Loaders fetch data server-side before render

---

## R2: Data Visualization Library — Visx

**Decision**: Visx (`@visx/*` packages) as primary visualization library, supplemented with Framer Motion for animations

**Rationale**:
- **Accessibility (non-negotiable)**: Visx renders SVG, giving full control over ARIA attributes, keyboard navigation, focus management, and screen reader support. This is the only library where genuine WCAG 2.1 AA compliance is achievable for interactive charts.
- **Bundle size**: ~12-20 KB gzipped for typical usage (tree-shakeable modular packages). Leaves headroom for the performance budget.
- **Custom design**: Zero visual opinions — enables the distinctive, beautiful design the platform requires. Works perfectly with Impeccable Skills for design refinement.
- **TypeScript-native**: Written in TypeScript with generic data type flow through scales and shapes.
- **Population pyramids**: Bidirectional horizontal bar charts are natural to compose with `@visx/shape` and `@visx/scale`.

**Alternatives considered**:
- **Recharts**: Easier to use but accessibility requires significant manual work, opinionated API limits bespoke visualization design. Rejected for accessibility and flexibility constraints.
- **Nivo**: Beautiful animations but weak accessibility, large bundle (~60-80KB). Rejected for WCAG compliance risk.
- **ECharts / Chart.js**: Canvas-based rendering is fundamentally incompatible with WCAG 2.1 AA. Eliminated.
- **Observable Plot**: Excellent accessibility defaults but non-React rendering model creates friction with interactive tooltips and state management. Rejected for React integration.

**Supplementary libraries**:
- **Framer Motion**: Animation for chart transitions (~30 KB gzipped, excellent React/SVG integration)
- **react-simple-maps**: Denmark map visualizations (SVG-based, accessible, ~8 KB gzipped)

**Visx packages needed**:
- `@visx/shape` — Bar, Line, Area, Arc primitives
- `@visx/scale` — D3 scales (linear, band, time)
- `@visx/axis` — Axis components
- `@visx/tooltip` — Tooltip hooks and components
- `@visx/responsive` — `ParentSize` responsive wrapper
- `@visx/group` — SVG grouping
- `@visx/grid` — Grid lines
- `@visx/geo` — Geographic projections (if using instead of react-simple-maps)

---

## R3: Danish Data Sources

### R3a: Statistics Denmark (Danmarks Statistik) — StatBank API

**Decision**: Use DST StatBank API as primary source for demographic, economic, and social data

**Key details**:
- **Base endpoint**: `https://api.statbank.dk/v1/`
- **Authentication**: None required (fully public)
- **Format**: JSON-stat via POST requests (parsed with `jsonstat-toolkit` npm package)
- **License**: Free with attribution ("Source: Danmarks Statistik")
- **Rate limits**: No strict limit, reasonable use expected

**Relevant tables for Demographic Shift topic**:

| Table | Data | Use Case |
|-------|------|----------|
| `FOLK1A` | Population by municipality, age, sex | Population pyramid |
| `FRKM121` | Population projections by age group | Future demographics |
| `AKU100` | Labor force survey | Workforce composition |
| `SHA1` | Healthcare expenditure by function | Healthcare costs |
| `BM011` | Housing price index by region | Housing prices |
| `EJEN5` | Property transactions | Housing market |
| `RAS308` | Employment by industry | Workforce analysis |
| `AUS07` | Unemployment statistics | Labor market |

**API endpoints**:
- `POST /v1/data/{tableid}/JSONSTAT` — Retrieve data
- `GET /v1/tableinfo/{tableid}` — Table metadata (variables, codes, time periods)
- `GET /v1/subjects` — Browse subject areas
- `GET /v1/tables` — List available tables

### R3b: Danish Parliament (Folketinget) — ODA API

**Decision**: Use Folketinget ODA API for political accountability data

**Key details**:
- **Base endpoint**: `https://oda.ft.dk/api/`
- **Type**: OData v4 REST API
- **Authentication**: None required
- **Format**: JSON (standard OData format)
- **License**: Open parliamentary data, attribution to "Folketinget" recommended

**Relevant entities**:

| Entity | Endpoint | Use Case |
|--------|----------|----------|
| `Afstemning` | `/api/Afstemning` | Vote events in parliament |
| `Stemme` | `/api/Stemme` | Individual vote records per politician |
| `Aktør` | `/api/Aktør` | Politicians, parties |
| `Sag` | `/api/Sag` | Bills and cases |
| `Tale` | `/api/Tale` | Parliamentary speeches |
| `Møde` | `/api/Møde` | Sessions/meetings |
| `Periode` | `/api/Periode` | Parliamentary periods |

**Query patterns** (OData):
```
# Individual politician's votes
/api/Stemme?$filter=aktørid eq {id}&$orderby=opdateringsdato desc&$top=50

# Votes on a specific case
/api/Stemme?$filter=afstemningid eq {id}

# Politician speeches
/api/Tale?$filter=tpierson eq {id}&$top=10&$expand=Møde
```

---

## R4: Content Management Strategy

**Decision**: File-based content management (MDX + JSON data files in repository)

**Rationale**:
- Single creator (MSJ) — no multi-user CMS needed.
- Version-controlled content via Git — natural audit trail, branching for drafts.
- Vercel auto-deploys on push — instant publishing workflow.
- No database or CMS infrastructure to maintain.
- Content structure is flexible and can evolve with the project.

**Alternatives considered**:
- **Headless CMS (Contentful, Sanity)**: Overhead for single creator. Adds external dependency. Rejected for simplicity.
- **Database (PostgreSQL, Supabase)**: Unnecessary complexity for static content. Rejected.
- **Custom admin interface**: Development overhead not justified for single creator. Rejected.

**Content workflow**:
1. Creator writes topic narrative in MDX files
2. Creator downloads/processes data from DST/ODA into JSON files
3. Creator configures visualizations in topic metadata
4. Push to GitHub → Vercel auto-deploys

**Future evolution**: If content management needs grow, a lightweight admin interface or CMS integration can be added without changing the data model.

---

## R5: Data Pipeline Strategy

**Decision**: Hybrid approach — pre-processed data files for stable datasets, server-side API calls for dynamic data

**Rationale**:
- Demographic data changes quarterly at most — pre-process into JSON files at build/deploy time or manually.
- Political voting records change during parliamentary sessions — fetch via server functions with caching.
- Minimizes runtime API dependencies for core content.

**Implementation**:
- **Pre-processed** (in `content/topics/*/data/`): Population statistics, historical trends, healthcare spending
- **Server-side fetched** (via `createServerFn`): Recent voting records, current parliamentary data
- **Cache strategy**: `stale-while-revalidate` with 1-hour TTL for parliamentary data, 24-hour for demographic data

---

## R6: Styling and Design

**Decision**: Tailwind CSS 4 with custom design tokens, enhanced by Impeccable Skills

**Rationale**:
- User specified Impeccable Skills for frontend design quality.
- Tailwind provides utility-first CSS with strong responsive design patterns.
- Custom design tokens ensure consistent visual language across the platform.
- Works seamlessly with Visx SVG charts (Tailwind classes on wrappers, CSS variables for chart colors).

**Design approach**:
- Mobile-first responsive layout
- Dark/light mode support for accessibility
- Consistent color palette derived from Danish design traditions (clean, Scandinavian aesthetic)
- Chart color palette designed for color-blind accessibility (minimum 4.5:1 contrast ratio)
- Typography optimized for Danish language (supports æ, ø, å characters naturally)

---

## R7: Testing Strategy

**Decision**: Vitest (unit + integration) + Playwright (E2E) + axe-core (accessibility)

**Rationale**:
- Vitest is the standard testing framework for Vite-based projects (TanStack Start uses Vite).
- Playwright provides cross-browser E2E testing matching the spec's acceptance scenarios.
- axe-core provides automated WCAG 2.1 AA validation.

**Test layers**:
1. **Unit (Vitest)**: Data transformation functions, API response parsing, chart data mapping, formatting utilities
2. **Integration (Vitest)**: Server functions with mocked external APIs, route loaders
3. **E2E (Playwright)**: User story acceptance scenarios (20 Given-When-Then from spec), accessibility audit per page
4. **Accessibility (axe-core + Playwright)**: Automated WCAG checks integrated into E2E suite

**Commands**:
```bash
npm run test          # Vitest unit + integration
npm run test:e2e      # Playwright E2E
npm run test:a11y     # Accessibility audit
```

---

## R8: Deployment and Infrastructure

**Decision**: Vercel with GitHub integration

**Rationale**:
- User specified Vercel deployment.
- GitHub integration provides automatic deployments on push.
- Vercel Edge Network provides CDN for static assets globally.
- Serverless functions handle dynamic API proxying (DST, ODA).
- Preview deployments for PR review.

**Configuration**:
- Build command: `npm run build`
- Output: Automatic detection via TanStack Start Vercel preset
- Environment variables: None needed (all external APIs are public/unauthenticated)
- Custom domain: Configured via Vercel dashboard

## Open Questions Resolved

1. **Content Management Approach**: File-based (MDX + JSON in repo). See R4.
2. **Data Pipeline Complexity**: Hybrid — pre-processed files for stable data, server functions for dynamic data. See R5.
3. **Visualization Customization**: Code-based React components built on Visx primitives. Each visualization is a custom component with configurable data inputs. See R2.
