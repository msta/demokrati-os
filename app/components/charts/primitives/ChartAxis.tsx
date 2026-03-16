import { AxisBottom, AxisLeft } from '@visx/axis'
import type { AxisScale } from '@visx/axis'
import { formatAxisLabel } from '~/lib/utils/formatting'

interface ChartAxisProps<Scale extends AxisScale> {
  scale: Scale
  orientation: 'bottom' | 'left'
  label?: string
  formatTick?: (value: unknown) => string
  numTicks?: number
  innerWidth?: number
  innerHeight?: number
}

export function ChartAxis<Scale extends AxisScale>({
  scale,
  orientation,
  label,
  formatTick,
  numTicks,
  innerWidth,
  innerHeight,
}: ChartAxisProps<Scale>) {
  const tickFormat = formatTick || ((v: unknown) => formatAxisLabel(Number(v)))

  if (orientation === 'bottom') {
    return (
      <AxisBottom
        top={innerHeight}
        scale={scale}
        numTicks={numTicks}
        tickFormat={tickFormat}
        stroke="#bcccdc"
        tickStroke="#bcccdc"
        label={label}
        labelProps={{
          fill: '#486581',
          fontSize: 12,
          textAnchor: 'middle',
        }}
        tickLabelProps={() => ({
          fill: '#627d98',
          fontSize: 11,
          textAnchor: 'middle',
          dy: '0.25em',
        })}
      />
    )
  }

  return (
    <AxisLeft
      scale={scale}
      numTicks={numTicks}
      tickFormat={tickFormat}
      stroke="#bcccdc"
      tickStroke="#bcccdc"
      label={label}
      labelProps={{
        fill: '#486581',
        fontSize: 12,
        textAnchor: 'middle',
      }}
      tickLabelProps={() => ({
        fill: '#627d98',
        fontSize: 11,
        textAnchor: 'end',
        dx: '-0.25em',
        dy: '0.25em',
      })}
    />
  )
}
