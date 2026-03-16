import { ParentSize } from '@visx/responsive'
import type { ReactNode } from 'react'

interface AccessibleChartProps {
  title: string
  description: string
  accessibilityLabel: string
  dataTable?: { headers: string[]; rows: (string | number)[][] }
  children: (dimensions: { width: number; height: number }) => ReactNode
  aspectRatio?: number
  minHeight?: number
}

export function AccessibleChart({
  title,
  description,
  accessibilityLabel,
  dataTable,
  children,
  aspectRatio = 16 / 9,
  minHeight = 200,
}: AccessibleChartProps) {
  return (
    <figure
      role="figure"
      aria-label={accessibilityLabel}
      className="relative w-full"
    >
      <figcaption className="mb-3">
        <h3 className="text-lg font-semibold text-primary-900">{title}</h3>
        <p className="mt-1 text-sm text-primary-600">{description}</p>
      </figcaption>

      <div
        className="w-full overflow-hidden rounded-lg border border-primary-100 bg-white"
        role="img"
        aria-label={accessibilityLabel}
      >
        <ParentSize debounceTime={150}>
          {({ width }) => {
            if (width < 10) return null
            const height = Math.max(
              Math.round(width / aspectRatio),
              minHeight,
            )
            return children({ width, height })
          }}
        </ParentSize>
      </div>

      {dataTable && (
        <details className="mt-2">
          <summary className="cursor-pointer text-sm text-primary-500 hover:text-primary-700">
            Vis data som tabel
          </summary>
          <div className="mt-2 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr>
                  {dataTable.headers.map((h) => (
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
                {dataTable.rows.map((row, i) => (
                  <tr
                    key={`row-${row[0]}-${i}`}
                    className={i % 2 === 0 ? 'bg-primary-50' : ''}
                  >
                    {row.map((cell, j) => (
                      <td key={`${i}-${j}`} className="px-3 py-1.5 text-primary-800">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  )
}
