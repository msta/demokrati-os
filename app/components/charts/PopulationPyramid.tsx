import { useMemo } from 'react'
import { scaleBand, scaleLinear } from '@visx/scale'
import { Bar } from '@visx/shape'
import { Group } from '@visx/group'
import { ChartAxis } from '~/components/charts/primitives/ChartAxis'
import { ChartLegend } from '~/components/charts/primitives/ChartLegend'
import { sortAgeGroups } from '~/lib/utils/chart-helpers'
import { formatNumber, formatAxisLabel } from '~/lib/utils/formatting'
import type { PopulationDataPoint } from '~/lib/data/schemas'

const MALE_COLOR = '#1e40af'
const FEMALE_COLOR = '#9f1239'

const LEGEND_ITEMS = [
  { label: 'Mænd', color: MALE_COLOR },
  { label: 'Kvinder', color: FEMALE_COLOR },
]

interface PopulationPyramidProps {
  data: PopulationDataPoint[]
  width: number
  height: number
  selectedYear?: number
}

export function PopulationPyramid({
  data,
  width,
  height,
  selectedYear,
}: PopulationPyramidProps) {
  const margin = { top: 32, right: 24, bottom: 48, left: 72 }

  const displayYear = useMemo(
    () => selectedYear ?? Math.max(...data.map((d) => d.year)),
    [data, selectedYear],
  )

  const yearData = useMemo(
    () => data.filter((d) => d.year === displayYear),
    [data, displayYear],
  )

  const ageGroups = useMemo(
    () => sortAgeGroups(yearData.map((d) => d.ageGroup)),
    [yearData],
  )

  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom

  const maxCount = useMemo(
    () => Math.max(...yearData.flatMap((d) => [d.male, d.female]), 0),
    [yearData],
  )

  const yScale = useMemo(
    () =>
      scaleBand<string>({
        domain: ageGroups,
        range: [innerHeight, 0],
        padding: 0.15,
      }),
    [ageGroups, innerHeight],
  )

  // x-axis is mirrored: male extends left from center, female extends right
  const xScale = useMemo(
    () =>
      scaleLinear<number>({
        domain: [0, maxCount],
        range: [0, innerWidth / 2],
        nice: true,
      }),
    [maxCount, innerWidth],
  )

  const midX = innerWidth / 2

  if (width < 10 || height < 10 || yearData.length === 0) return null

  return (
    <figure
      role="figure"
      aria-label={`Befolkningspyramide for ${displayYear} — fordeling af mænd og kvinder efter aldersgruppe`}
    >
      <figcaption className="mb-2 text-center text-sm font-medium text-primary-700">
        Befolkningspyramide — {displayYear}
      </figcaption>
      <ChartLegend items={LEGEND_ITEMS} className="mb-2 justify-center" />
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`Befolkningspyramide for ${displayYear} — fordeling af mænd og kvinder efter aldersgruppe`}
      >
        <Group top={margin.top} left={margin.left}>
          {/* Male bars — extend left from center */}
          {yearData.map((d) => {
            const barWidth = xScale(d.male)
            const barY = yScale(d.ageGroup) ?? 0
            const barHeight = yScale.bandwidth()

            return (
              <Bar
                key={`male-${d.ageGroup}`}
                x={midX - barWidth}
                y={barY}
                width={barWidth}
                height={barHeight}
                fill={MALE_COLOR}
                aria-label={`Mænd ${d.ageGroup}: ${formatNumber(d.male)}`}
              />
            )
          })}

          {/* Female bars — extend right from center */}
          {yearData.map((d) => {
            const barWidth = xScale(d.female)
            const barY = yScale(d.ageGroup) ?? 0
            const barHeight = yScale.bandwidth()

            return (
              <Bar
                key={`female-${d.ageGroup}`}
                x={midX}
                y={barY}
                width={barWidth}
                height={barHeight}
                fill={FEMALE_COLOR}
                aria-label={`Kvinder ${d.ageGroup}: ${formatNumber(d.female)}`}
              />
            )
          })}

          {/* Center dividing line */}
          <line
            x1={midX}
            y1={0}
            x2={midX}
            y2={innerHeight}
            stroke="#bcccdc"
            strokeWidth={1}
            strokeDasharray="3,3"
          />

          {/* Y-axis: age group labels */}
          <ChartAxis
            scale={yScale}
            orientation="left"
            label="Aldersgruppe"
            formatTick={(v) => String(v)}
          />

          {/* X-axis: counts (bottom) */}
          <ChartAxis
            scale={scaleLinear<number>({
              domain: [-maxCount, maxCount],
              range: [0, innerWidth],
              nice: true,
            })}
            orientation="bottom"
            innerHeight={innerHeight}
            numTicks={6}
            formatTick={(v) => formatAxisLabel(Math.abs(Number(v)))}
          />
        </Group>
      </svg>
    </figure>
  )
}
