# Quickstart: Danish Society Insights Platform

**Branch**: `001-danish-society-insights` | **Date**: 2026-03-15

## Prerequisites

- Node.js 20+ (LTS)
- npm 10+ or pnpm
- Git

## Setup

```bash
# Clone the repository
git clone https://github.com/[username]/demokrati-os.git
cd demokrati-os

# Switch to feature branch
git checkout 001-danish-society-insights

# Install dependencies (--legacy-peer-deps needed for visx + React 19)
npm install --legacy-peer-deps

# Start development server
npm run dev
```

The development server starts at `http://localhost:3000`.

## Project Initialization

When starting from scratch, create the TanStack Start project:

```bash
npx create-start@latest .
```

Then install additional dependencies:

```bash
# Visualization
npm install @visx/shape @visx/scale @visx/axis @visx/tooltip @visx/responsive @visx/group @visx/grid
npm install framer-motion
npm install react-simple-maps

# Data parsing
npm install jsonstat-toolkit

# Validation
npm install zod

# Content
npm install @mdx-js/rollup @mdx-js/react

# Development
npm install -D tailwindcss @tailwindcss/vite
npm install -D vitest @testing-library/react @testing-library/jest-dom
npm install -D playwright @axe-core/playwright
npm install -D @biomejs/biome
```

## Key Commands

```bash
# Development
npm run dev              # Start dev server (http://localhost:3000)
npm run build            # Production build
npm run preview          # Preview production build locally

# Testing
npm run test             # Run Vitest (unit + integration)
npm run test:watch       # Vitest in watch mode
npm run test:e2e         # Run Playwright E2E tests
npm run test:a11y        # Run accessibility tests

# Code Quality
npm run lint             # Biome lint
npm run format           # Biome format
npm run check            # Biome lint + format check

# Content
npm run fetch:dst        # Fetch latest data from Statistics Denmark (manual script)
```

## Configuration Files

### `app.config.ts`
```typescript
import { defineConfig } from '@tanstack/react-start/config'

export default defineConfig({
  server: {
    preset: 'vercel',
  },
})
```

### `app/styles/app.css` (Tailwind 4)
```css
@import "tailwindcss";

@theme {
  --color-primary-*: /* Danish-inspired blue scale */;
  --color-party-a: #E4002B;  /* Socialdemokratiet */
  --color-party-v: #004B87;  /* Venstre */
  /* ... etc */
}
```

### `biome.json`
```json
{
  "$schema": "https://biomejs.dev/schemas/latest/schema.json",
  "organizeImports": { "enabled": true },
  "linter": { "enabled": true, "rules": { "recommended": true } },
  "formatter": { "enabled": true, "indentStyle": "space", "indentWidth": 2 }
}
```

## Project Structure Overview

```
app/
├── routes/          # File-based routing (TanStack Router)
├── components/
│   ├── charts/      # Visx-based visualization components
│   ├── layout/      # Navigation, footer, page layouts
│   └── ui/          # Shared UI primitives
├── lib/
│   ├── data/        # API clients (DST, ODA) and schemas
│   ├── content/     # Content loaders
│   └── utils/       # Formatting, helpers
├── client.tsx       # Client entry
├── router.tsx       # Router config
└── routeTree.gen.ts # Auto-generated

content/
├── topics/          # Topic content (MDX + JSON data + metadata)
└── politicians/     # Static reference data

tests/
├── unit/            # Vitest unit tests
├── integration/     # Vitest integration tests
└── e2e/             # Playwright E2E tests
```

## Development Workflow

1. **Content changes**: Edit files in `content/`, push to GitHub → auto-deploys to Vercel
2. **Code changes**: Create branch → develop → run tests → PR → merge → auto-deploys
3. **Data updates**: Run `npm run fetch:dst` to refresh data files, commit, push

## External APIs (No Auth Required)

- **Statistics Denmark**: `https://api.statbank.dk/v1/` — Population, healthcare, housing, employment data
- **Danish Parliament**: `https://oda.ft.dk/api/` — Voting records, politicians, speeches, cases

Both APIs are fully public and free to use with attribution.

## Deployment

Connected to Vercel via GitHub integration:
- Push to `main` → production deployment
- Push to feature branches → preview deployment
- No environment variables needed (all APIs are public)
