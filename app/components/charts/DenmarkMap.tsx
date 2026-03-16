import { useCallback, useMemo, useState } from 'react'
import { scaleLinear } from '@visx/scale'
import { formatNumber } from '~/lib/utils/formatting'

interface RegionDataPoint {
  regionId: string
  regionName: string
  value: number
}

interface DenmarkMapProps {
  data: RegionDataPoint[]
  width: number
  height: number
  unit?: string
  title?: string
}

/**
 * Simplified SVG path data for Denmark's 5 regions.
 * These are approximate outlines positioned for a viewBox of "0 0 500 600".
 */
const REGION_PATHS: Record<string, string> = {
  nordjylland:
    'M180,20 L220,15 L260,10 L300,18 L330,40 L345,70 L340,100 L330,130 L310,150 L280,155 L260,160 L240,170 L220,175 L200,170 L180,160 L165,145 L155,120 L150,95 L155,65 L165,40 Z',
  midtjylland:
    'M155,120 L165,145 L180,160 L200,170 L220,175 L240,170 L260,160 L280,155 L310,150 L320,170 L315,200 L310,230 L300,260 L280,275 L260,280 L240,285 L220,290 L200,285 L180,275 L160,260 L145,240 L135,215 L130,190 L135,160 L145,140 Z',
  syddanmark:
    'M130,190 L135,215 L145,240 L160,260 L180,275 L200,285 L220,290 L240,285 L260,280 L270,300 L265,330 L255,360 L240,385 L220,400 L200,410 L180,405 L160,390 L145,370 L130,345 L120,320 L115,290 L118,260 L122,230 Z',
  sjaelland:
    'M310,250 L340,240 L370,245 L395,260 L410,285 L415,315 L410,345 L395,370 L375,385 L355,390 L335,385 L315,375 L300,355 L290,330 L285,305 L290,275 Z',
  hovedstaden:
    'M350,200 L380,195 L410,200 L435,215 L450,240 L455,265 L448,290 L435,305 L415,315 L410,285 L395,260 L370,245 L340,240 L335,220 Z',
}

/**
 * Approximate label positions (x, y) for each region, used for text placement.
 */
const REGION_LABEL_POSITIONS: Record<string, { x: number; y: number }> = {
  nordjylland: { x: 245, y: 90 },
  midtjylland: { x: 225, y: 210 },
  syddanmark: { x: 195, y: 330 },
  sjaelland: { x: 350, y: 315 },
  hovedstaden: { x: 405, y: 250 },
}

const COLOR_RANGE_START = '#e0e7ff'
const COLOR_RANGE_END = '#1e3a5f'
const HOVER_STROKE = '#102a43'
const DEFAULT_STROKE = '#627d98'
const LEGEND_STEPS = 5

export function DenmarkMap({
  data,
  width,
  height,
  unit = '',
  title,
}: DenmarkMapProps) {
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null)
  const [focusedRegion, setFocusedRegion] = useState<string | null>(null)

  const dataMap = useMemo(() => {
    const map = new Map<string, RegionDataPoint>()
    for (const d of data) {
      map.set(d.regionId.toLowerCase(), d)
    }
    return map
  }, [data])

  const valueDomain = useMemo(() => {
    if (data.length === 0) return [0, 1] as [number, number]
    const values = data.map((d) => d.value)
    return [Math.min(...values), Math.max(...values)] as [number, number]
  }, [data])

  const colorScale = useMemo(
    () =>
      scaleLinear<string>({
        domain: valueDomain,
        range: [COLOR_RANGE_START, COLOR_RANGE_END],
      }),
    [valueDomain],
  )

  const activeRegionId = hoveredRegion ?? focusedRegion

  const activeData = activeRegionId ? dataMap.get(activeRegionId) : null

  const formatValue = useCallback(
    (value: number) => {
      const formatted = formatNumber(value)
      return unit ? `${formatted} ${unit}` : formatted
    },
    [unit],
  )

  const chartTitle = title ?? 'Danmarkskort'

  // Build legend gradient stops
  const legendStops = useMemo(() => {
    const stops: Array<{ value: number; color: string }> = []
    for (let i = 0; i < LEGEND_STEPS; i++) {
      const t = i / (LEGEND_STEPS - 1)
      const value = valueDomain[0] + t * (valueDomain[1] - valueDomain[0])
      stops.push({ value, color: colorScale(value) })
    }
    return stops
  }, [valueDomain, colorScale])

  // Build the data table for screen readers
  const dataTableHeaders = ['Region', `Værdi${unit ? ` (${unit})` : ''}`]
  const dataTableRows: (string | number)[][] = data.map((d) => [
    d.regionName,
    d.value,
  ])

  if (width < 10 || height < 10) return null

  // Compute the SVG scale factor to fit within the provided width/height
  const viewBoxWidth = 500
  const viewBoxHeight = 600
  const legendHeight = 48
  const titleHeight = title ? 32 : 0
  const availableHeight = height - legendHeight - titleHeight
  const scaleX = width / viewBoxWidth
  const scaleY = availableHeight / viewBoxHeight
  const scaleFactor = Math.min(scaleX, scaleY)
  const mapWidth = viewBoxWidth * scaleFactor
  const mapHeight = viewBoxHeight * scaleFactor
  const offsetX = (width - mapWidth) / 2

  return (
    <figure
      role="figure"
      aria-label={chartTitle}
    >
      {title && (
        <figcaption className="mb-2 text-center text-sm font-medium text-primary-700">
          {title}
        </figcaption>
      )}

      <svg
        width={width}
        height={availableHeight}
        role="img"
        aria-label={`Kort over Danmark: ${chartTitle}`}
      >
        <g transform={`translate(${offsetX}, 0) scale(${scaleFactor})`}>
          {Object.entries(REGION_PATHS).map(([regionId, pathD]) => {
            const regionData = dataMap.get(regionId)
            const fillColor = regionData
              ? colorScale(regionData.value)
              : '#d9e2ec'
            const isActive = activeRegionId === regionId

            return (
              <g key={regionId}>
                <path
                  d={pathD}
                  fill={fillColor}
                  stroke={isActive ? HOVER_STROKE : DEFAULT_STROKE}
                  strokeWidth={isActive ? 2.5 : 1}
                  style={{
                    cursor: 'pointer',
                    transition: 'fill 0.2s ease, stroke-width 0.15s ease',
                    outline: 'none',
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={
                    regionData
                      ? `${regionData.regionName}: ${formatValue(regionData.value)}`
                      : `${regionId} — ingen data`
                  }
                  onMouseEnter={() => setHoveredRegion(regionId)}
                  onMouseLeave={() => setHoveredRegion(null)}
                  onFocus={() => setFocusedRegion(regionId)}
                  onBlur={() => setFocusedRegion(null)}
                />
                {/* Region abbreviation label */}
                {REGION_LABEL_POSITIONS[regionId] && (
                  <text
                    x={REGION_LABEL_POSITIONS[regionId].x}
                    y={REGION_LABEL_POSITIONS[regionId].y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={12}
                    fontWeight={500}
                    fill={
                      regionData && regionData.value > (valueDomain[0] + valueDomain[1]) / 2
                        ? '#f0f4f8'
                        : '#102a43'
                    }
                    pointerEvents="none"
                    aria-hidden="true"
                  >
                    {regionData?.regionName ?? regionId}
                  </text>
                )}
              </g>
            )
          })}
        </g>
      </svg>

      {/* Tooltip */}
      {activeData && (
        <div
          className="mt-1 flex justify-center"
          role="status"
          aria-live="polite"
        >
          <div className="rounded-lg border border-primary-200 bg-white px-3 py-2 shadow-lg">
            <p className="mb-0.5 text-xs font-semibold text-primary-900">
              {activeData.regionName}
            </p>
            <p className="text-xs text-primary-700">
              {formatValue(activeData.value)}
            </p>
          </div>
        </div>
      )}

      {/* Legend: continuous color scale */}
      <div
        className="mt-2 flex items-center justify-center gap-2"
        role="img"
        aria-label={`Farveskala fra ${formatNumber(valueDomain[0])} til ${formatNumber(valueDomain[1])}${unit ? ` ${unit}` : ''}`}
      >
        <span className="text-xs text-primary-600">
          {formatNumber(valueDomain[0])}
        </span>
        <div className="flex h-3 w-32 overflow-hidden rounded-sm">
          {legendStops.map((stop, i) => (
            <div
              key={i}
              className="h-full flex-1"
              style={{ backgroundColor: stop.color }}
              aria-hidden="true"
            />
          ))}
        </div>
        <span className="text-xs text-primary-600">
          {formatNumber(valueDomain[1])}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>

      {/* Visually hidden data table for screen readers */}
      <details className="mt-2">
        <summary className="cursor-pointer text-sm text-primary-500 hover:text-primary-700">
          Vis data som tabel
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr>
                {dataTableHeaders.map((h) => (
                  <th
                    key={h}
                    scope="col"
                    className="px-3 py-2 text-left font-medium text-primary-700"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dataTableRows.map((row, i) => (
                <tr
                  key={`row-${row[0]}-${i}`}
                  className={i % 2 === 0 ? 'bg-primary-50' : ''}
                >
                  {row.map((cell, j) => (
                    <td
                      key={`${i}-${j}`}
                      className="px-3 py-1.5 text-primary-800"
                    >
                      {typeof cell === 'number' ? formatNumber(cell) : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}
