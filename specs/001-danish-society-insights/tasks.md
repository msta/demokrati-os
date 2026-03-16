# Tasks: Danish Society Insights Platform

**Input**: Design documents from `/specs/001-danish-society-insights/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/routes.md, contracts/data-sources.md, quickstart.md

**Tests**: Included per constitution principle II (Test-First Development — NON-NEGOTIABLE).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: TanStack Start project initialization, tooling, and basic configuration

- [x] T001 Initialize TanStack Start project with Vite plugin and configure `vite.config.ts` with `tanstackStart()` plugin
- [x] T002 Install visualization dependencies: `@visx/shape @visx/scale @visx/axis @visx/tooltip @visx/responsive @visx/group @visx/grid`, `framer-motion`, `react-simple-maps`
- [x] T003 [P] Install data and validation dependencies: `jsonstat-toolkit`, `zod`
- [x] T004 [P] Install content dependencies (deferred MDX rollup — using direct MDX loading)
- [x] T005 [P] Install and configure Tailwind CSS 4 with custom design tokens (party colors, Danish palette) in `app/styles/app.css`
- [x] T006 [P] Install and configure Biome linter/formatter in `biome.json`
- [x] T007 [P] Install and configure Vitest with `@testing-library/react` and `@testing-library/jest-dom` for unit/integration testing
- [x] T008 [P] Install and configure Playwright with `@axe-core/playwright` for E2E and accessibility testing
- [x] T009 Configure TypeScript strict mode in `tsconfig.json`
- [x] T010 Add npm scripts to `package.json`: `dev`, `build`, `preview`, `test`, `test:watch`, `test:e2e`, `test:a11y`, `lint`, `format`, `check`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**CRITICAL**: No user story work can begin until this phase is complete

### Type Definitions

- [x] T011 [P] Define core TypeScript interfaces (Topic, VisualizationConfig, DataSourceRef, TopicConnectionRef, PoliticalContext, VoteReference, PoliticianRef, CaseReference) in `app/lib/data/schemas.ts`
- [x] T012 [P] Define data point interfaces (PopulationDataPoint, TimeSeriesDataPoint, WorkforceDataPoint) in `app/lib/data/schemas.ts`
- [x] T013 [P] Define runtime interfaces (Politician, Party, VoteRecord, SpeechRecord) in `app/lib/data/schemas.ts`
- [x] T014 [P] Define route loader data interfaces (IndexLoaderData, TopicsLoaderData, TopicLoaderData, PoliticiansLoaderData, PoliticianLoaderData) in `app/lib/data/schemas.ts`
- [x] T015 [P] Create Zod validation schemas for DST and ODA API requests/responses in `app/lib/data/schemas.ts`

### API Clients

- [x] T016 Implement DST StatBank API client with methods `getPopulationByAge`, `getTimeSeries`, `getWorkforceData`, `getTableInfo` in `app/lib/data/dst-client.ts`
- [x] T017 Implement ODA Parliament API client with methods `getPoliticians`, `getPolitician`, `getVotingHistory`, `getVoteEvent`, `getSpeeches`, `searchCases` in `app/lib/data/oda-client.ts`

### Utilities

- [x] T018 [P] Implement Danish number/date formatting utilities (locale-aware, Danish currency, percentage) in `app/lib/utils/formatting.ts`
- [x] T019 [P] Implement chart data transformation helpers (scale helpers, color mapping, responsive breakpoints) in `app/lib/utils/chart-helpers.ts`

### Content Infrastructure

- [x] T020 Implement topic content loader that reads `content/topics/*/meta.json` and MDX files in `app/lib/content/topics.ts`
- [x] T021 [P] Create static party reference data file with all Danish party letters, names, colors in `content/politicians/parties.json`

### Chart Primitives

- [x] T022 Create AccessibleChart wrapper component with keyboard navigation, screen reader support, and visually hidden data table in `app/components/charts/primitives/AccessibleChart.tsx`
- [x] T023 [P] Create ChartAxis component with Danish number formatting and responsive label sizing in `app/components/charts/primitives/ChartAxis.tsx`
- [x] T024 [P] Create ChartTooltip component with Framer Motion animations and accessible focus management in `app/components/charts/primitives/ChartTooltip.tsx`
- [x] T025 [P] Create ChartLegend component with accessible color indicators and keyboard navigation in `app/components/charts/primitives/ChartLegend.tsx`

### Layout Components

- [x] T026 Create root layout `__root.tsx` with `<html lang="da">`, viewport meta, skip-to-content link, and global styles in `app/routes/__root.tsx`
- [x] T027 [P] Create Navigation component with route links (Emner, Politikere, Om) and mobile hamburger menu in `app/components/layout/Navigation.tsx`
- [x] T028 [P] Create Footer component with data source credits, last updated timestamp, and GitHub link in `app/components/layout/Footer.tsx`

### Shared UI

- [x] T029 [P] Create LoadingSkeleton component for async data loading states in `app/components/ui/LoadingSkeleton.tsx`

### Foundational Tests

- [x] T030 [P] Write unit tests for DST client (mocked HTTP responses, JSON-stat parsing) in `tests/unit/lib/dst-client.test.ts`
- [x] T031 [P] Write unit tests for ODA client (mocked OData responses, entity parsing) in `tests/unit/lib/oda-client.test.ts`
- [x] T032 [P] Write unit tests for formatting utilities (Danish numbers, dates, currency) in `tests/unit/lib/formatting.test.ts`
- [x] T033 [P] Write unit tests for chart-helpers (data transformations, scale calculations) in `tests/unit/lib/chart-helpers.test.ts`
- [x] T034 [P] Write unit tests for topic content loader (meta.json parsing, MDX loading) in `tests/unit/lib/topics.test.ts`

**Checkpoint**: Foundation ready — user story implementation can now begin in parallel

---

## Phase 3: User Story 1 — View Demographic Insights (Priority: P1) MVP

**Goal**: Users can explore visualizations of Denmark's demographic shift (population pyramid, workforce composition, healthcare costs, housing prices) with clear interpretive context

**Independent Test**: Load the demographic topic page, view population pyramid + workforce + healthcare visualizations, verify responsive layout, verify data source citations, verify accessibility compliance

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [x] T035 [P] [US1] Write unit tests for PopulationPyramid chart (data mapping, age group rendering, male/female bars) in `tests/unit/components/charts/PopulationPyramid.test.ts`
- [x] T036 [P] [US1] Write unit tests for TrendLineChart (multi-series rendering, hover states, axis labels) in `tests/unit/components/charts/TrendLineChart.test.ts`
- [x] T037 [P] [US1] Write unit tests for StackedAreaChart (area stacking, category colors, legend) in `tests/unit/components/charts/StackedAreaChart.test.ts`
- [x] T038 [P] [US1] Write E2E test for topic exploration acceptance scenarios (US1 scenarios 1-5) in `tests/e2e/topic-exploration.spec.ts`

### Content for User Story 1

- [x] T039 [P] [US1] Create demographic topic metadata with visualization configs, data sources, and political context references in `content/topics/demografisk-udvikling/meta.json`
- [x] T040 [P] [US1] Create demographic topic MDX narrative explaining the demographic shift, its causes, and implications in `content/topics/demografisk-udvikling/index.mdx`
- [x] T041 [P] [US1] Create pre-processed population-by-age data file (fetched from DST FOLK1A table, 2015-2025) in `content/topics/demografisk-udvikling/data/population-by-age.json`
- [x] T042 [P] [US1] Create pre-processed workforce composition data file (fetched from DST AKU100 table) in `content/topics/demografisk-udvikling/data/workforce-composition.json`
- [x] T043 [P] [US1] Create pre-processed healthcare costs data file (fetched from DST SHA1 table) in `content/topics/demografisk-udvikling/data/healthcare-costs.json`
- [x] T044 [P] [US1] Create pre-processed housing prices data file (fetched from DST BM011 table) in `content/topics/demografisk-udvikling/data/housing-prices.json`

### Chart Components for User Story 1

- [x] T045 [US1] Implement PopulationPyramid chart with bidirectional horizontal bars, age groups, male/female split, accessible labels in `app/components/charts/PopulationPyramid.tsx`
- [x] T046 [P] [US1] Implement TrendLineChart with multi-series support, interactive tooltips with plain-language context, responsive sizing in `app/components/charts/TrendLineChart.tsx`
- [x] T047 [P] [US1] Implement StackedAreaChart with category breakdown, animated transitions, accessible color palette in `app/components/charts/StackedAreaChart.tsx`

### UI Components for User Story 1

- [x] T048 [P] [US1] Create TopicCard component for topic listing with title, subtitle, tags, visualization count in `app/components/layout/TopicCard.tsx`
- [x] T049 [P] [US1] Create DataSourceCitation component displaying provider, retrieval date, and source link in `app/components/ui/DataSourceCitation.tsx`

### Routes for User Story 1

- [x] T050 [US1] Implement topic detail route with loader (reads meta.json, MDX, data files), renders narrative + visualizations + data citations in `app/routes/emner/$topicSlug.tsx`
- [x] T051 [US1] Implement topics listing route with loader (reads all published topics), tag filtering via `?tag=` search param in `app/routes/emner/index.tsx`
- [x] T052 [US1] Implement landing page route with loader (featured topics by priority), hero section, topic grid in `app/routes/index.tsx`

### Server Functions for User Story 1

- [x] T053 [US1] Create `fetchDSTData` server function with Zod validation, JSON-stat parsing via `jsonstat-toolkit`, stale-while-revalidate caching in `app/lib/data/dst-client.ts`

**Checkpoint**: User Story 1 fully functional — demographic topic with 3+ visualizations, responsive, accessible, with data citations

---

## Phase 4: User Story 2 — Track Political Accountability (Priority: P2)

**Goal**: Users can see how politicians voted on topics, view individual politician profiles with voting history and speeches, and access political context on topic pages

**Independent Test**: View the demographic topic's political accountability section, click through to a politician profile, view their voting history and speeches, verify ODA data integration

### Tests for User Story 2

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [x] T054 [P] [US2] Write unit tests for VotingRecordChart (vote type rendering, party colors, for/against/absent breakdown) in `tests/unit/components/charts/VotingRecordChart.test.ts`
- [x] T055 [P] [US2] Write integration tests for ODA server functions (politician fetching, vote history, caching) in `tests/integration/api/oda-server-functions.test.ts`
- [x] T056 [P] [US2] Write E2E test for political accountability acceptance scenarios (US2 scenarios 1-5) in `tests/e2e/political-accountability.spec.ts`

### Chart Components for User Story 2

- [x] T057 [US2] Implement VotingRecordChart with for/against/absent breakdown, party color coding, vote event details in `app/components/charts/VotingRecordChart.tsx`

### Server Functions for User Story 2

- [x] T058 [US2] Create `fetchODAData` server function with OData query building, Zod validation, 1-hour caching in `app/lib/data/oda-client.ts`
- [x] T059 [US2] Create `fetchPoliticianVotes` server function fetching voting history from ODA Stemme endpoint in `app/lib/data/oda-client.ts`

### Routes for User Story 2

- [x] T060 [US2] Add political context section to topic detail page (relevant votes, key politicians, related cases) in `app/routes/emner/$topicSlug.tsx`
- [x] T061 [US2] Implement politicians listing route with loader (fetches from ODA API), party filter `?parti=`, name search `?q=` in `app/routes/politikere/index.tsx`
- [x] T062 [US2] Implement politician detail route with loader (details, voting history, speeches, topic relevance) in `app/routes/politikere/$politicianId.tsx`

**Checkpoint**: User Stories 1 AND 2 both work independently — topics show political context, politician profiles functional

---

## Phase 5: User Story 3 — Discover Topic Interconnections (Priority: P3)

**Goal**: Users can explore how topics connect (demographics → housing, healthcare, workforce), navigate between related topics with breadcrumbs, and see cross-topic visualizations

**Independent Test**: Start on demographic topic, see related topic connections, navigate to a connected topic (e.g., housing), verify breadcrumb trail, verify connection explanations

### Tests for User Story 3

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [x] T063 [P] [US3] Write unit tests for topic connection rendering (strength indicators, relationship labels, bidirectional links) in `tests/unit/components/TopicConnections.test.ts`
- [x] T064 [P] [US3] Write E2E test for topic interconnection scenarios (US3 scenarios 1-5) in `tests/e2e/topic-interconnections.spec.ts`

### Content for User Story 3

- [x] T065 [P] [US3] Add topic connection references (housing, healthcare, workforce) to demographic topic metadata in `content/topics/demografisk-udvikling/meta.json`
- [x] T066 [P] [US3] Create placeholder topic metadata for connected topics (housing market, healthcare system) with reciprocal connections in `content/topics/boligmarkedet/meta.json` and `content/topics/sundhedssystemet/meta.json`

### Components for User Story 3

- [x] T067 [US3] Create TopicConnections component showing related topics with relationship descriptions, strength indicators, and supporting data in `app/components/layout/TopicConnections.tsx`
- [x] T068 [P] [US3] Create Breadcrumbs component for topic exploration path tracking in `app/components/ui/Breadcrumbs.tsx`

### Route Updates for User Story 3

- [x] T069 [US3] Add topic connections section and breadcrumbs to topic detail page in `app/routes/emner/$topicSlug.tsx`
- [x] T070 [US3] Add related topics section to topic listing page showing connection graph overview in `app/routes/emner/index.tsx`

**Checkpoint**: All user stories 1-3 independently functional — topic interconnections navigable with breadcrumbs

---

## Phase 6: User Story 4 — Contribute and Iterate (Priority: P4)

**Goal**: Content creator (MSJ) can add new topics with data, create visualizations via configuration, and publish via Git push workflow

**Independent Test**: Create a new topic directory with meta.json, index.mdx, and data files; verify it appears on the topics listing page after deployment; verify data validation catches malformed files

### Tests for User Story 4

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [x] T071 [P] [US4] Write unit tests for data fetch script (DST table download, JSON-stat to JSON conversion, file output) in `tests/unit/scripts/fetch-dst.test.ts`
- [x] T072 [P] [US4] Write integration tests for content validation (meta.json schema, data file format, MDX compilation) in `tests/integration/content-validation.test.ts`

### Scripts for User Story 4

- [x] T073 [US4] Create `fetch:dst` npm script that downloads data from DST StatBank API tables, converts JSON-stat to typed JSON files in `scripts/fetch-dst.ts`
- [x] T074 [US4] Create content validation script that validates all topic meta.json files against Zod schemas and checks data file integrity in `scripts/validate-content.ts`

### Content Tooling for User Story 4

- [x] T075 [US4] Create topic content template with example meta.json, index.mdx, and data file structure in `content/topics/_template/`
- [x] T076 [US4] Add MDX compilation and rendering support with `@mdx-js/rollup` integration in Vite config in `app.config.ts`

**Checkpoint**: Content creation workflow complete — new topics can be added via file creation and Git push

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories — SEO, performance, accessibility audit, sharing

- [x] T077 [P] Add SEO meta tags, Open Graph tags, and JSON-LD structured data to all route pages in `app/routes/__root.tsx` and individual route files
- [x] T078 [P] Implement ShareButton component with URL generation and social sharing preview metadata in `app/components/ui/ShareButton.tsx`
- [x] T079 [P] Implement DenmarkMap chart component with react-simple-maps for geographic data visualization in `app/components/charts/DenmarkMap.tsx`
- [x] T080 [P] Create About page with mission statement, methodology, data sources, and creator info in `app/routes/om.tsx`
- [x] T081 [P] Write accessibility audit E2E tests running axe-core on all routes in `tests/e2e/accessibility.spec.ts`
- [x] T082 [P] Add route-based code splitting and lazy loading for chart components to meet < 200KB initial bundle target
- [x] T083 Configure Vercel deployment with `vercel.json` (cache headers, rewrites, edge config)
- [x] T084 Run quickstart.md validation — verify all setup commands work on fresh clone
- [x] T085 Cross-browser responsive testing (Chrome, Firefox, Safari, Edge) for all visualization components

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational phase completion — MVP
- **User Story 2 (Phase 4)**: Depends on Foundational phase completion — can start parallel to US1
- **User Story 3 (Phase 5)**: Depends on US1 content existing (needs demographic topic for connections)
- **User Story 4 (Phase 6)**: Depends on Foundational phase completion — can start parallel to US1/US2
- **Polish (Phase 7)**: Depends on US1 completion at minimum

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) — No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) — Independently testable; integrates with topic pages from US1 when both complete
- **User Story 3 (P3)**: Depends on US1 (needs at least one topic with content to show connections) — Can start after T039-T044 complete
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) — Independently testable; content workflow benefits from US1 as reference

### Within Each User Story

- Tests MUST be written and FAIL before implementation
- Content/data files before components that consume them
- Chart components before routes that render them
- Server functions before routes that call them
- Core implementation before integration

### Parallel Opportunities

- All Setup tasks T002-T008 marked [P] can run in parallel
- All Foundational type definitions T011-T015 can run in parallel
- API clients T016-T017 can run in parallel
- Utilities T018-T019 can run in parallel
- Chart primitives T023-T025 can run in parallel
- Layout components T027-T028 can run in parallel
- All foundational tests T030-T034 can run in parallel
- All US1 content tasks T039-T044 can run in parallel
- US1 chart components T046-T047 can run in parallel (after T045 PopulationPyramid establishes pattern)
- US2 tests T054-T056 can run in parallel
- US3 content tasks T065-T066 can run in parallel
- All Polish tasks T077-T085 can run in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all tests for US1 together:
Task: "Write unit tests for PopulationPyramid in tests/unit/components/charts/PopulationPyramid.test.ts"
Task: "Write unit tests for TrendLineChart in tests/unit/components/charts/TrendLineChart.test.ts"
Task: "Write unit tests for StackedAreaChart in tests/unit/components/charts/StackedAreaChart.test.ts"
Task: "Write E2E test for topic exploration in tests/e2e/topic-exploration.spec.ts"

# Launch all content/data files together:
Task: "Create demographic topic metadata in content/topics/demografisk-udvikling/meta.json"
Task: "Create demographic topic MDX in content/topics/demografisk-udvikling/index.mdx"
Task: "Create population-by-age data in content/topics/demografisk-udvikling/data/population-by-age.json"
Task: "Create workforce composition data in content/topics/demografisk-udvikling/data/workforce-composition.json"
Task: "Create healthcare costs data in content/topics/demografisk-udvikling/data/healthcare-costs.json"
Task: "Create housing prices data in content/topics/demografisk-udvikling/data/housing-prices.json"

# Launch parallelizable chart components:
Task: "Implement TrendLineChart in app/components/charts/TrendLineChart.tsx"
Task: "Implement StackedAreaChart in app/components/charts/StackedAreaChart.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T010)
2. Complete Phase 2: Foundational (T011-T034)
3. Complete Phase 3: User Story 1 (T035-T053)
4. **STOP and VALIDATE**: Test US1 independently — demographic topic with 3+ visualizations, responsive, accessible
5. Deploy to Vercel preview for demo

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo (Political accountability)
4. Add User Story 3 → Test independently → Deploy/Demo (Topic connections)
5. Add User Story 4 → Test independently → Deploy/Demo (Content workflow)
6. Polish phase → Final quality pass → Production deployment
7. Each story adds value without breaking previous stories

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
- All external APIs (DST StatBank, ODA Parliament) are public and require no authentication
- Content files in `content/` are pre-processed at build time; runtime API calls use server functions with caching
- Constitution mandates: WCAG 2.1 AA compliance, FCP < 1.5s, TTI < 3.5s, < 200KB initial JS bundle
