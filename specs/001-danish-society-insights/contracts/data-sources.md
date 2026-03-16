# Data Source Integration Contracts: Danish Society Insights Platform

**Branch**: `001-danish-society-insights` | **Date**: 2026-03-15

## Statistics Denmark (DST) — StatBank API

### Base Configuration

```typescript
const DST_BASE_URL = "https://api.statbank.dk/v1"
```

### Endpoints Used

#### `POST /data/{tableId}/JSONSTAT` — Retrieve Data

**Request**:
```typescript
interface DSTDataRequest {
  table: string                    // Table ID (e.g., "FOLK1A")
  format: "JSONSTAT"               // Always JSON-stat
  variables: DSTVariable[]
}

interface DSTVariable {
  code: string                     // Variable code (e.g., "TID", "ALDER", "KØN")
  values: string[]                 // Specific values or ["*"] for all
}
```

**Example request body**:
```json
{
  "table": "FOLK1A",
  "format": "JSONSTAT",
  "variables": [
    { "code": "TID", "values": ["2015K1", "2016K1", "2017K1", "2018K1", "2019K1", "2020K1", "2021K1", "2022K1", "2023K1", "2024K1", "2025K1"] },
    { "code": "ALDER", "values": ["*"] },
    { "code": "KØN", "values": ["1", "2"] }
  ]
}
```

**Response**: JSON-stat format (parsed with `jsonstat-toolkit`)

**Error handling**:
- HTTP 400: Invalid table ID or variable codes → Show "Data unavailable" with contact link
- HTTP 429: Rate limited → Retry with exponential backoff (max 3 retries)
- HTTP 500/503: Server error → Show cached data if available, otherwise error state with retry

#### `GET /tableinfo/{tableId}` — Table Metadata

**Response includes**: Variable names, valid codes, time periods, table description.
**Use**: Pre-validate data requests, discover available time periods.

#### `GET /subjects` — Subject Areas

**Response includes**: Hierarchical subject tree.
**Use**: Discovery (admin/development tool, not user-facing).

### DST Client Interface

```typescript
interface DSTClient {
  // Fetch population data for population pyramid
  getPopulationByAge(years: number[]): Promise<PopulationDataPoint[]>

  // Fetch time series data (healthcare, housing, employment)
  getTimeSeries(tableId: string, variables: DSTVariable[]): Promise<TimeSeriesDataPoint[]>

  // Fetch workforce composition
  getWorkforceData(years: number[]): Promise<WorkforceDataPoint[]>

  // Get table metadata (available years, variables)
  getTableInfo(tableId: string): Promise<DSTTableInfo>
}
```

### Caching Strategy

| Data Type | Cache Duration | Invalidation |
|-----------|---------------|-------------|
| Population data | 24 hours | Manual on data update |
| Healthcare costs | 24 hours | Manual on data update |
| Housing prices | 24 hours | Manual on data update |
| Table metadata | 7 days | On deploy |

---

## Danish Parliament (Folketinget) — ODA API

### Base Configuration

```typescript
const ODA_BASE_URL = "https://oda.ft.dk/api"
```

### Endpoints Used

#### `GET /Afstemning` — Vote Events

**Query parameters** (OData):
- `$filter`: Filter votes (e.g., by date range, case)
- `$orderby`: Sort (e.g., `dato desc`)
- `$top`: Limit results (max ~200)
- `$skip`: Pagination offset
- `$expand`: Include related entities

**Example**:
```
GET /api/Afstemning?$filter=dato gt 2024-01-01&$orderby=dato desc&$top=20
```

**Response shape**:
```typescript
interface ODAVoteEvent {
  id: number
  nummer: number
  konklusion: string        // "Vedtaget" | "Forkastet"
  vedtaget: boolean
  kommentar: string
  dato: string              // ISO date
  sagstrinid: number
}
```

#### `GET /Stemme` — Individual Vote Records

**Query**:
```
GET /api/Stemme?$filter=aktørid eq {politicianId}&$orderby=opdateringsdato desc&$top=50
```

**Response shape**:
```typescript
interface ODAVoteRecord {
  id: number
  aktørid: number           // Politician ID
  afstemningid: number      // Vote event ID
  typeid: number            // 1=For, 2=Against, 3=Absent, 4=Not participating
  opdateringsdato: string
}

// Vote type mapping
const VOTE_TYPES: Record<number, string> = {
  1: "for",
  2: "imod",
  3: "fraværende",
  4: "ikke-deltaget"
}
```

#### `GET /Aktør` — Politicians and Parties

**Query** (filter to current members of parliament):
```
GET /api/Aktør?$filter=typeid eq 5&$expand=AktørAktør($filter=rolleid eq 15)&$top=200
```

**Response shape**:
```typescript
interface ODAPolitician {
  id: number
  fornavn: string           // First name
  efternavn: string         // Last name
  biession: string          // Photo URL path
  typeid: number            // 5 = Person
  gruppenavnkort: string    // Party abbreviation
}
```

#### `GET /Tale` — Speeches

**Query**:
```
GET /api/Tale?$filter=tpierson eq {politicianId}&$orderby=starttid desc&$top=10
```

#### `GET /Sag` — Parliamentary Cases

**Query**:
```
GET /api/Sag?$filter=typeid eq 3&$orderby=opdateringsdato desc&$top=20
```

### ODA Client Interface

```typescript
interface ODAClient {
  // Fetch all current members of parliament
  getPoliticians(): Promise<Politician[]>

  // Fetch individual politician details
  getPolitician(aktørId: number): Promise<Politician>

  // Fetch voting history for a politician
  getVotingHistory(aktørId: number, options?: {
    limit?: number
    since?: string   // ISO date
  }): Promise<VoteRecord[]>

  // Fetch vote event details with breakdown
  getVoteEvent(afstemningId: number): Promise<{
    event: ODAVoteEvent
    votes: ODAVoteRecord[]
  }>

  // Fetch speeches for a politician
  getSpeeches(aktørId: number, limit?: number): Promise<SpeechRecord[]>

  // Search cases by keyword
  searchCases(query: string, limit?: number): Promise<CaseReference[]>
}
```

### Caching Strategy

| Data Type | Cache Duration | Invalidation |
|-----------|---------------|-------------|
| Politician list | 1 hour | On request |
| Politician details | 1 hour | On request |
| Voting history | 1 hour | On request |
| Vote events | 1 hour | On request |
| Speeches | 6 hours | On request |
| Cases | 1 hour | On request |

### Error Handling

| Scenario | Response | User Impact |
|----------|----------|-------------|
| ODA API down | Return cached data (if available) or empty state | "Parlamentariske data er midlertidigt utilgængelige" |
| ODA API slow (> 5s) | Timeout, return partial data | Show available data with loading indicator for rest |
| Invalid politician ID | 404 | "Denne politiker blev ikke fundet" |
| OData query error | Log error, return empty | Graceful empty state |

---

## Zod Validation Schemas

```typescript
// Input validation for server functions
const dstRequestSchema = z.object({
  tableId: z.string().min(1).max(20),
  variables: z.array(z.object({
    code: z.string(),
    values: z.array(z.string())
  }))
})

const odaRequestSchema = z.object({
  entity: z.enum(["Afstemning", "Stemme", "Aktør", "Sag", "Tale", "Møde"]),
  filter: z.string().optional(),
  orderby: z.string().optional(),
  top: z.number().min(1).max(200).optional(),
  skip: z.number().min(0).optional(),
  expand: z.string().optional()
})
```

## Attribution Requirements

All pages displaying data must include:
- **DST data**: "Kilde: Danmarks Statistik" with link to specific table
- **ODA data**: "Kilde: Folketinget" with link to oda.ft.dk
- Timestamp of last data retrieval
- Link to source methodology where applicable
