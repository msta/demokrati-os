import { useTooltip, useTooltipInPortal } from '@visx/tooltip'
import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'

export interface TooltipData {
  title: string
  items: Array<{ label: string; value: string; color?: string }>
}

interface ChartTooltipProps {
  children: (helpers: {
    showTooltip: (args: { tooltipData: TooltipData; tooltipLeft: number; tooltipTop: number }) => void
    hideTooltip: () => void
    tooltipOpen: boolean
  }) => ReactNode
}

export function ChartTooltip({ children }: ChartTooltipProps) {
  const { tooltipData, tooltipLeft, tooltipTop, tooltipOpen, showTooltip, hideTooltip } =
    useTooltip<TooltipData>()

  const { containerRef, TooltipInPortal } = useTooltipInPortal({
    detectBounds: true,
    scroll: true,
  })

  return (
    <div ref={containerRef} className="relative">
      {children({ showTooltip, hideTooltip, tooltipOpen })}

      <AnimatePresence>
        {tooltipOpen && tooltipData && (
          <TooltipInPortal
            top={tooltipTop}
            left={tooltipLeft}
            unstyled
            applyPositionStyle
          >
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.15 }}
              className="rounded-lg border border-primary-200 bg-white px-3 py-2 shadow-lg"
              role="tooltip"
            >
              <p className="mb-1 text-xs font-semibold text-primary-900">
                {tooltipData.title}
              </p>
              {tooltipData.items.map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-xs">
                  {item.color && (
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                  )}
                  <span className="text-primary-600">{item.label}:</span>
                  <span className="font-medium text-primary-800">{item.value}</span>
                </div>
              ))}
            </motion.div>
          </TooltipInPortal>
        )}
      </AnimatePresence>
    </div>
  )
}
