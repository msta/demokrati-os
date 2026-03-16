import { useMemo } from 'react'
import { scaleLinear } from '@visx/scale'
import { LinePath } from '@visx/shape'
import { Group } from '@visx/group'
import { curveMonotoneX } from '@visx/curve'
import { ChartAxis } from '~/components/charts/primitives/ChartAxis'
import { ChartLegend } from '~/components/charts/primitives/ChartLegend'
import { getChartColor } from '~/lib/utils/chart-helpers'
import { formatAxisLabel } from '~/lib/utils/formatting'
import type { TimeSeriesDataPoint } from '~/lib/data/schemas'

interface TrendLineChartProps {
  data: TimeSeriesDataPoint[]
  width: number
  height: number
  title: string
  unit: string
}

interface SeriesData {
  category: string
  displayName: string
  points: TimeSeriesDataPoint[]
  color: string
}

export function TrendLineChart({
  data,
  width,
  height,
  title,
  unit,
}: TrendLineChartProps) {
  const margin = { top: 24, right: 24, bottom: 48, left: 64 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom

  const seriesList = useMemo<SeriesData[]>(() => {
    const grouped = new Map<string, TimeSeriesDataPoint[]>()

    for (const d of data) {
      const key = d.category ?? d.label ?? 'Standard'
      const existing = grouped.get(key)
      if (existing) {
        existing.push(d)
      } else {
        grouped.set(key, [d])
      }
    }

    // Sort each series by year (and quarter if present)
    const result: SeriesData[] = []
    let index = 0
    for (const [category, points] of grouped) {
      const sorted = [...points].sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year
        return (a.quarter ?? 0) - (b.quarter ?? 0)
      })
      // Use the label from the first data point as the display name for the legend
      const displayName = sorted[0]?.label ?? category
      result.push({
        category,
        displayName,
        points: sorted,
        color: getChartColor(index),
      })
      index++
    }

    return result
  }, [data])

  const legendItems = useMemo(
    () => seriesList.map((s) => ({ label: s.displayName, color: s.color })),
    [seriesList],
  )

  // Compute x value: year + quarter fraction for sub-annual data
  const getX = (d: TimeSeriesDataPoint) =>
    d.quarter ? d.year + (d.quarter - 1) / 4 : d.year

  const allPoints = seriesList.flatMap((s) => s.points)

  const xDomain = useMemo(() => {
    const xs = allPoints.map(getX)
    return [Math.min(...xs), Math.max(...xs)] as [number, number]
  }, [allPoints])

  const yDomain = useMemo(() => {
    const values = allPoints.map((d) => d.value)
    const min = Math.min(...values)
    const max = Math.max(...values)
    // Provide a 5% buffer on both ends for readability
    const padding = (max - min) * 0.05 || 1
    return [Math.max(0, min - padding), max + padding] as [number, number]
  }, [allPoints])

  const xScale = useMemo(
    () =>
      scaleLinear<number>({
        domain: xDomain,
        range: [0, innerWidth],
      }),
    [xDomain, innerWidth],
  )

  const yScale = useMemo(
    () =>
      scaleLinear<number>({
        domain: yDomain,
        range: [innerHeight, 0],
        nice: true,
      }),
    [yDomain, innerHeight],
  )

  if (width < 10 || height < 10 || data.length === 0) return null

  return (
    <figure
      role="figure"
      aria-label={`Linjediagram: ${title}`}
    >
      <figcaption className="mb-2 text-center text-sm font-medium text-primary-700">
        {title}
      </figcaption>
      <ChartLegend items={legendItems} className="mb-2 justify-center" />
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`Linjediagram: ${title}`}
      >
        <Group top={margin.top} left={margin.left}>
          {/* Y-axis */}
          <ChartAxis
            scale={yScale}
            orientation="left"
            label={unit}
            numTicks={6}
            formatTick={(v) => formatAxisLabel(Number(v))}
          />

          {/* X-axis */}
          <ChartAxis
            scale={xScale}
            orientation="bottom"
            innerHeight={innerHeight}
            numTicks={Math.min(8, xDomain[1] - xDomain[0])}
            formatTick={(v) => String(Math.round(Number(v)))}
          />

          {/* Data lines */}
          {seriesList.map((series) => (
            <LinePath<TimeSeriesDataPoint>
              key={series.category}
              data={series.points}
              x={(d) => xScale(getX(d))}
              y={(d) => yScale(d.value)}
              stroke={series.color}
              strokeWidth={2}
              curve={curveMonotoneX}
            />
          ))}
        </Group>
      </svg>
    </figure>
  )
}
