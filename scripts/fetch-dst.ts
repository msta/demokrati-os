/**
 * fetch-dst.ts
 *
 * Fetches data from the DST (Danmarks Statistik) StatBank API, parses the
 * JSON-stat response, and writes the result as a typed JSON array.
 *
 * Usage:
 *   npx tsx scripts/fetch-dst.ts --table FOLK1A --output content/topics/demografisk-udvikling/data/population-by-age.json
 *   npx tsx scripts/fetch-dst.ts --table FOLK1A --output output.json --variables 'TID:*;KØN:1,2;ALDER:*'
 *
 * Options:
 *   --table     DST table ID (required, e.g. FOLK1A, BM011, SHA1)
 *   --output    Output file path for the JSON result (required)
 *   --variables Optional variable filters in format 'CODE:val1,val2;CODE2:val1,val2'
 *              Use '*' for all values. Defaults to all time periods if omitted.
 */

import * as fs from 'node:fs'
import * as path from 'node:path'

const DST_BASE_URL = 'https://api.statbank.dk/v1'

// ---------------------------------------------------------------------------
// CLI argument parsing
// ---------------------------------------------------------------------------

interface CliArgs {
  table: string
  output: string
  variables: Array<{ code: string; values: string[] }>
}

function parseArgs(argv: string[]): CliArgs {
  const args: Partial<CliArgs> = {}
  let variablesRaw: string | undefined

  for (let i = 2; i < argv.length; i++) {
    switch (argv[i]) {
      case '--table':
        args.table = argv[++i]
        break
      case '--output':
        args.output = argv[++i]
        break
      case '--variables':
        variablesRaw = argv[++i]
        break
      default:
        console.error(`Unknown argument: ${argv[i]}`)
        printUsage()
        process.exit(1)
    }
  }

  if (!args.table) {
    console.error('Error: --table is required')
    printUsage()
    process.exit(1)
  }

  if (!args.output) {
    console.error('Error: --output is required')
    printUsage()
    process.exit(1)
  }

  // Validate table ID
  if (!validateTableId(args.table)) {
    console.error(`Error: Invalid table ID "${args.table}". Must be 1-20 alphanumeric characters.`)
    process.exit(1)
  }

  // Parse variables
  const variables = parseVariables(variablesRaw)

  return {
    table: args.table,
    output: args.output,
    variables,
  }
}

function validateTableId(tableId: string): boolean {
  if (!tableId || tableId.trim().length === 0) return false
  if (tableId.length > 20) return false
  return /^[A-Za-z0-9_]+$/.test(tableId)
}

function parseVariables(raw?: string): Array<{ code: string; values: string[] }> {
  if (!raw) {
    // Default: fetch all time periods
    return [{ code: 'TID', values: ['*'] }]
  }

  return raw.split(';').map((segment) => {
    const [code, valuesStr] = segment.split(':')
    const values = valuesStr === '*' ? ['*'] : valuesStr.split(',')
    return { code: code.trim(), values }
  })
}

function printUsage(): void {
  console.log(`
Usage: npx tsx scripts/fetch-dst.ts --table <TABLE_ID> --output <PATH> [--variables <VARS>]

Options:
  --table       DST StatBank table ID (e.g. FOLK1A, BM011, SHA1)
  --output      Output file path for the JSON result
  --variables   Optional: variable filters as 'CODE:val1,val2;CODE2:*'

Examples:
  npx tsx scripts/fetch-dst.ts --table FOLK1A --output content/topics/demografisk-udvikling/data/population-by-age.json
  npx tsx scripts/fetch-dst.ts --table FOLK1A --output output.json --variables 'TID:2023K1,2024K1;KØN:1,2;ALDER:*'
`)
}

// ---------------------------------------------------------------------------
// DST API interaction
// ---------------------------------------------------------------------------

async function fetchFromDST(
  tableId: string,
  variables: Array<{ code: string; values: string[] }>,
): Promise<Record<string, unknown>> {
  const url = `${DST_BASE_URL}/data/${tableId}/JSONSTAT`

  console.log(`Fetching from DST: ${url}`)
  console.log(`Variables: ${JSON.stringify(variables)}`)

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      table: tableId,
      format: 'JSONSTAT',
      variables,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error')
    throw new Error(
      `DST API error: ${response.status} ${response.statusText}\n${errorText}`,
    )
  }

  return (await response.json()) as Record<string, unknown>
}

// ---------------------------------------------------------------------------
// JSON-stat parsing
// ---------------------------------------------------------------------------

interface ParsedRecord {
  [key: string]: string | number
}

function parseJsonStat(jsonstat: Record<string, unknown>): ParsedRecord[] {
  const dataset =
    (jsonstat as Record<string, Record<string, unknown>>).dataset || jsonstat
  const dimensions = dataset.dimension as Record<
    string,
    { category: { index: Record<string, number>; label: Record<string, string> } }
  >
  const values = dataset.value as number[]
  const size = dataset.size as number[]

  if (!dimensions || !values || !size) {
    throw new Error('Invalid JSON-stat response: missing dimension, value, or size')
  }

  const dimKeys = Object.keys(dimensions)
  const dimCategories = dimKeys.map((key) => {
    const cat = dimensions[key].category
    const indices = Object.entries(cat.index).sort((a, b) => a[1] - b[1])
    return indices.map(([id]) => ({ id, label: cat.label[id] || id }))
  })

  const results: ParsedRecord[] = []

  for (let i = 0; i < values.length; i++) {
    let idx = i
    const entry: ParsedRecord = { value: values[i] }

    for (let d = dimKeys.length - 1; d >= 0; d--) {
      const catSize = dimCategories[d].length
      const catIdx = idx % catSize
      idx = Math.floor(idx / catSize)
      entry[dimKeys[d]] = dimCategories[d][catIdx].id
      entry[`${dimKeys[d]}_label`] = dimCategories[d][catIdx].label
    }

    results.push(entry)
  }

  return results
}

// ---------------------------------------------------------------------------
// File output
// ---------------------------------------------------------------------------

function writeOutput(outputPath: string, data: ParsedRecord[]): void {
  const resolvedPath = path.resolve(outputPath)
  const dir = path.dirname(resolvedPath)

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  const json = JSON.stringify(data, null, 2)
  fs.writeFileSync(resolvedPath, json, 'utf-8')
  console.log(`Wrote ${data.length} records to ${resolvedPath}`)
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const args = parseArgs(process.argv)

  try {
    const jsonstat = await fetchFromDST(args.table, args.variables)
    const records = parseJsonStat(jsonstat)

    if (records.length === 0) {
      console.warn('Warning: API returned zero data records')
    }

    writeOutput(args.output, records)
    console.log('Done.')
  } catch (error) {
    if (error instanceof Error) {
      console.error(`Error: ${error.message}`)
    } else {
      console.error('An unexpected error occurred:', error)
    }
    process.exit(1)
  }
}

main()
