// Packages
import React, { useState } from 'react';

// Local Imports
import { Plot } from './plot';
import { SeriesPaint } from './series-paint';

// Types
import type { PlotPoint } from './plot';

/**
 * One column of a ColumnChart.
 */
export interface ColumnDatum {
  /**
   * Category under the column.
   */
  label: string;

  /**
   * Column amount, zero or more.
   */
  value: number;

  /**
   * Trend amount at this column, on the same scale as `value`.
   */
  trend?: number;
}

/**
 * Props for the ColumnChart component.
 */
export interface ColumnChartProps {
  /**
   * The columns, left to right.
   */
  data: ColumnDatum[];

  /**
   * Accessible name for the chart.
   */
  label: string;

  /**
   * What the columns measure, for the legend and tooltip.
   */
  valueLabel: string;

  /**
   * What the trend line measures. The line draws only when this is set, and
   * every datum then needs a `trend`.
   */
  trendLabel?: string;

  /**
   * Formats amounts. Defaults to grouped digits.
   */
  formatValue?: (value: number) => string;

  /**
   * Plot height in px. Defaults to 176.
   */
  height?: number;

  /**
   * Optional extra class names.
   */
  className?: string;
}

/**
 * Molded columns on a light L-shaped axis, with an optional smooth trend line
 * on the same scale (never a second axis). Each column's full-height band is
 * the hover, tap and focus target for its tooltip, and a visually hidden table
 * carries every amount.
 *
 * @param {ColumnChartProps} props - Component props.
 * @returns {React.JSX.Element} The rendered chart.
 */
function ColumnChart({
  data,
  label,
  valueLabel,
  trendLabel,
  formatValue = (v: number): string => v.toLocaleString(),
  height = 176,
  className = '',
}: ColumnChartProps): React.JSX.Element {
  const [active, setActive] = useState<number | null>(null);
  const max = Plot.ceiling(Math.max(0, ...data.map((d: ColumnDatum): number => Math.max(d.value, d.trend ?? 0))));
  const points = data.map((d: ColumnDatum, i: number): PlotPoint => ({
    x: ((i + 0.5) / data.length) * 100,
    y: 100 - ((d.trend ?? 0) / max) * 100,
  }));
  const current = active === null ? undefined : data[active];

  return (
    <figure className={`m-0 flex flex-col gap-sm ${className}`.trim()}>
      <div className='flex'>
        <div
          className='flex flex-col justify-between pr-xsm text-right text-xs leading-none tabular-nums text-foreground-subtle'
          style={{ height }}
          aria-hidden='true'>
          {[max, max / 2, 0].map((tick: number): React.JSX.Element => <span key={tick}>{formatValue(tick)}</span>)}
        </div>
        <div className='min-w-0 flex-1'>
          <div
            className='relative border-b-2 border-l-2 border-foreground'
            style={{ height }}
            onPointerLeave={(): void => setActive(null)}>
            <div className='absolute inset-0 flex'>
              {data.map((d: ColumnDatum, i: number): React.JSX.Element => (
                <div
                  key={d.label}
                  role='img'
                  aria-label={`${d.label}: ${formatValue(d.value)} ${valueLabel}${trendLabel ? `, ${formatValue(d.trend ?? 0)} ${trendLabel}` : ''}`}
                  tabIndex={0}
                  className='flex h-full flex-1 items-end justify-center px-px outline-none focus-visible:bg-muted'
                  onPointerEnter={(): void => setActive(i)}
                  onFocus={(): void => setActive(i)}
                  onBlur={(): void => setActive(null)}>
                  <div
                    className={`w-3/5 max-w-6 rounded-t-sm bg-[image:var(--arw-fader-mold)] transition ${active === i ? 'brightness-125' : ''}`.trim()}
                    style={{
                      height: `${(d.value / max) * 100}%`,
                      backgroundColor: SeriesPaint.at(0),
                    }} />
                </div>
              ))}
            </div>
            {trendLabel && (
              <svg
                viewBox='0 0 100 100'
                preserveAspectRatio='none'
                className='pointer-events-none absolute inset-0 h-full w-full overflow-visible'>
                <path
                  d={Plot.curve(points)}
                  fill='none'
                  stroke={SeriesPaint.at(1)}
                  strokeWidth='3'
                  strokeLinecap='round'
                  vectorEffect='non-scaling-stroke' />
              </svg>
            )}
            {current && active !== null && (
              <div
                className='pointer-events-none absolute bottom-full z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-md border border-[color:var(--arw-fader-bevel)] bg-surface px-sm py-xsm text-xs shadow-overlay'
                style={{ left: `${points[active]?.x ?? 0}%` }}>
                <div className='mb-0.5 text-foreground-subtle'>{current.label}</div>
                <div className='flex items-center gap-1.5'>
                  <span className='h-0.5 w-2.5' style={{ background: SeriesPaint.at(0) }} />
                  <span className='font-bold text-foreground'>{formatValue(current.value)}</span>
                  <span className='text-foreground-muted'>{valueLabel}</span>
                </div>
                {trendLabel && (
                  <div className='flex items-center gap-1.5'>
                    <span className='h-0.5 w-2.5' style={{ background: SeriesPaint.at(1) }} />
                    <span className='font-bold text-foreground'>{formatValue(current.trend ?? 0)}</span>
                    <span className='text-foreground-muted'>{trendLabel}</span>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className='flex pt-1.5 text-xs text-foreground-subtle' aria-hidden='true'>
            {data.map((d: ColumnDatum): React.JSX.Element => <span key={d.label} className='min-w-0 flex-1 truncate text-center'>{d.label}</span>)}
          </div>
        </div>
      </div>
      {trendLabel && (
        <figcaption className='flex gap-md text-xs text-foreground-muted'>
          <span className='flex items-center gap-1.5'>
            <span className='h-2.5 w-2.5 rounded-sm' style={{ background: SeriesPaint.at(0) }} />
            {valueLabel}
          </span>
          <span className='flex items-center gap-1.5'>
            <span className='h-[3px] w-3.5 rounded-full' style={{ background: SeriesPaint.at(1) }} />
            {trendLabel}
          </span>
        </figcaption>
      )}
      <table className='sr-only'>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope='col'>Category</th>
            <th scope='col'>{valueLabel}</th>
            {trendLabel && <th scope='col'>{trendLabel}</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((d: ColumnDatum): React.JSX.Element => (
            <tr key={d.label}>
              <th scope='row'>{d.label}</th>
              <td>{formatValue(d.value)}</td>
              {trendLabel && <td>{formatValue(d.trend ?? 0)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export default ColumnChart;
