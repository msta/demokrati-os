import { useMemo } from 'react'
import { scaleLinear } from '@visx/scale'
import { Group } from '@visx/group'
import { stack as d3Stack, area as d3Area, curveMonotoneX } from 'd3-shape'
import { ChartAxis } from '~/components/charts/primitives/ChartAxis'
import { ChartLegend } from '~/components/charts/primitives/ChartLegend'
import { CHART_COLORS } from '~/lib/utils/chart-helpers'
import { formatAxisLabel } from '~/lib/utils/formatting'
import type { WorkforceDataPoint } from '~/lib/data/schemas'

const STACK_KEYS = ['employed', 'unemployed', 'retired', 'students', 'other'] as const
type StackKey = (typeof STACK_KEYS)[number]

const DANISH_LABELS: Record<StackKey, string> = {
  employed: 'Beskæftigede',
  unemployed: 'Arbejdsløse',
  retired: 'Pensionerede',
  students: 'Studerende',
  other: 'Øvrige',
}

const STACK_COLORS: Record<StackKey, string> = {
  employed: CHART_COLORS[0],   // blue-800
  unemployed: CHART_COLORS[1], // rose-800
  retired: CHART_COLORS[2],    // green-800
  students: CHART_COLORS[3],   // orange-800
  other: CHART_COLORS[4],      // purple-800
}

interface StackedAreaChartProps {
  data: WorkforceDataPoint[]
  width: number
  height: number
}

export function StackedAreaChart({
  data,
  width,
  height,
}: StackedAreaChartProps) {
  const margin = { top: 24, right: 24, bottom: 48, left: 64 }
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom

  const sortedData = useMemo(
    () => [...data].sort((a, b) => a.year - b.year),
    [data],
  )

  const legendItems = useMemo(
    () =>
      STACK_KEYS.map((key) => ({
        label: DANISH_LABELS[key],
        color: STACK_COLORS[key],
      })),
    [],
  )

  const xScale = useMemo(
    () =>
      scaleLinear<number>({
        domain: [
          Math.min(...sortedData.map((d) => d.year)),
          Math.max(...sortedData.map((d) => d.year)),
        ],
        range: [0, innerWidth],
      }),
    [sortedData, innerWidth],
  )

  const yMax = useMemo(
    () => Math.max(...sortedData.map((d) => d.total), 0),
    [sortedData],
  )

  const yScale = useMemo(
    () =>
      scaleLinear<number>({
        domain: [0, yMax],
        range: [innerHeight, 0],
        nice: true,
      }),
    [yMax, innerHeight],
  )

  // Compute the stacked layout using d3-shape
  const stackedSeries = useMemo(() => {
    const stackGenerator = d3Stack<WorkforceDataPoint, StackKey>()
      .keys([...STACK_KEYS])

    return stackGenerator(sortedData)
  }, [sortedData])

  // Build an area path generator
  const areaGenerator = useMemo(
    () =>
      d3Area<[number, number]>()
        .x((_d, i) => xScale(sortedData[i]?.year ?? 0))
        .y0((d) => yScale(d[0]))
        .y1((d) => yScale(d[1]))
        .curve(curveMonotoneX),
    [xScale, yScale, sortedData],
  )

  if (width < 10 || height < 10 || sortedData.length === 0) return null

  return (
    <figure
      role="figure"
      aria-label="Stakket arealdiagram over arbejdsstyrkens sammensætning over tid"
    >
      <ChartLegend items={legendItems} className="mb-2 justify-center" />
      <svg
        width={width}
        height={height}
        role="img"
        aria-label="Stakket arealdiagram over arbejdsstyrkens sammensætning over tid"
      >
        <Group top={margin.top} left={margin.left}>
          {/* Y-axis */}
          <ChartAxis
            scale={yScale}
            orientation="left"
            label="Antal"
            numTicks={6}
            formatTick={(v) => formatAxisLabel(Number(v))}
          />

          {/* X-axis */}
          <ChartAxis
            scale={xScale}
            orientation="bottom"
            innerHeight={innerHeight}
            numTicks={Math.min(
              8,
              sortedData.length > 1
                ? sortedData[sortedData.length - 1].year - sortedData[0].year
                : 1,
            )}
            formatTick={(v) => String(Math.round(Number(v)))}
          />

          {/* Stacked area paths — rendered in reverse order so the first key is on top visually */}
          {stackedSeries.map((series) => {
            const key = series.key as StackKey
            const pathData = areaGenerator(series as unknown as [number, number][])
            return (
              <path
                key={key}
                d={pathData ?? ''}
                fill={STACK_COLORS[key]}
                opacity={0.85}
                aria-label={DANISH_LABELS[key]}
              />
            )
          })}
        </Group>
      </svg>
    </figure>
  )
}
