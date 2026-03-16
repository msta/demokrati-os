import { useMemo } from 'react'
import { scaleBand, scaleLinear } from '@visx/scale'
import { Bar } from '@visx/shape'
import { Group } from '@visx/group'
import { ChartAxis } from '~/components/charts/primitives/ChartAxis'
import { ChartLegend } from '~/components/charts/primitives/ChartLegend'
import { getPartyColor, getChartDimensions, getInnerDimensions } from '~/lib/utils/chart-helpers'
import { formatNumber } from '~/lib/utils/formatting'

const FOR_COLOR = '#166534'
const IMOD_COLOR = '#9f1239'
const FRAVÆRENDE_COLOR = '#6b7280'

const LEGEND_ITEMS = [
  { label: 'For', color: FOR_COLOR },
  { label: 'Imod', color: IMOD_COLOR },
  { label: 'Fraværende', color: FRAVÆRENDE_COLOR },
]

export interface PartyVoteBreakdown {
  partyLetter: string
  partyName: string
  for: number
  imod: number
  fraværende: number
}

interface VotingRecordChartProps {
  data: PartyVoteBreakdown[]
  width: number
  height: number
  title?: string
}

export function VotingRecordChart({
  data,
  width,
  height,
  title,
}: VotingRecordChartProps) {
  const { margin } = getChartDimensions(width)
  const { innerWidth, innerHeight } = getInnerDimensions({ width, height, margin })

  const partyLetters = useMemo(
    () => data.map((d) => d.partyLetter),
    [data],
  )

  const maxVotes = useMemo(
    () => Math.max(...data.map((d) => d.for + d.imod + d.fraværende), 0),
    [data],
  )

  const yScale = useMemo(
    () =>
      scaleBand<string>({
        domain: partyLetters,
        range: [0, innerHeight],
        padding: 0.2,
      }),
    [partyLetters, innerHeight],
  )

  const xScale = useMemo(
    () =>
      scaleLinear<number>({
        domain: [0, maxVotes],
        range: [0, innerWidth],
        nice: true,
      }),
    [maxVotes, innerWidth],
  )

  if (width < 10 || height < 10 || data.length === 0) return null

  const chartTitle = title ?? 'Afstemningsresultat fordelt på partier'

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
      <ChartLegend items={LEGEND_ITEMS} className="mb-2 justify-center" />
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={chartTitle}
      >
        <Group top={margin.top} left={margin.left}>
          {/* Y-axis: party letters */}
          <ChartAxis
            scale={yScale}
            orientation="left"
            label="Parti"
            formatTick={(v) => String(v)}
          />

          {/* X-axis: vote counts */}
          <ChartAxis
            scale={xScale}
            orientation="bottom"
            innerHeight={innerHeight}
            label="Stemmer"
            numTicks={6}
            formatTick={(v) => formatNumber(Number(v))}
          />

          {/* Stacked horizontal bars */}
          {data.map((d) => {
            const barY = yScale(d.partyLetter) ?? 0
            const barHeight = yScale.bandwidth()

            const forWidth = xScale(d.for)
            const imodWidth = xScale(d.imod)
            const fraværendeWidth = xScale(d.fraværende)

            const imodX = forWidth
            const fraværendeX = forWidth + imodWidth

            return (
              <Group key={d.partyLetter}>
                {/* For segment */}
                {d.for > 0 && (
                  <Bar
                    x={0}
                    y={barY}
                    width={forWidth}
                    height={barHeight}
                    fill={FOR_COLOR}
                    aria-label={`${d.partyName} (${d.partyLetter}) — For: ${formatNumber(d.for)}`}
                  />
                )}

                {/* Imod segment */}
                {d.imod > 0 && (
                  <Bar
                    x={imodX}
                    y={barY}
                    width={imodWidth}
                    height={barHeight}
                    fill={IMOD_COLOR}
                    aria-label={`${d.partyName} (${d.partyLetter}) — Imod: ${formatNumber(d.imod)}`}
                  />
                )}

                {/* Fraværende segment */}
                {d.fraværende > 0 && (
                  <Bar
                    x={fraværendeX}
                    y={barY}
                    width={fraværendeWidth}
                    height={barHeight}
                    fill={FRAVÆRENDE_COLOR}
                    aria-label={`${d.partyName} (${d.partyLetter}) — Fraværende: ${formatNumber(d.fraværende)}`}
                  />
                )}

                {/* Party color indicator stripe */}
                <rect
                  x={-4}
                  y={barY}
                  width={3}
                  height={barHeight}
                  fill={getPartyColor(d.partyLetter)}
                  rx={1}
                  aria-hidden="true"
                />
              </Group>
            )
          })}
        </Group>
      </svg>
    </figure>
  )
}
