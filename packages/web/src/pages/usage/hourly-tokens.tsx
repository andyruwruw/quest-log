// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import { useActiveMark } from '../../hooks/use-active-mark';
import { Plot } from '../../components/ui/data/plot';
import { SeriesPaint } from '../../components/ui/data/series-paint';
import ChartTip from './chart-tip';

// Types
import type { PlotPoint } from '../../components/ui/data/plot';

/**
 * Props for the HourlyTokens component.
 */
interface HourlyTokensProps {
  /**
   * Tokens per hour, hour 0 first.
   */
  values: number[];

  /**
   * Plot height in px.
   */
  height: number;
}

/**
 * Tokens per hour today as one line over a light fill.
 *
 * @param {HourlyTokensProps} props - Component props.
 * @returns {React.JSX.Element} The rendered chart.
 */
function HourlyTokens({
  values,
  height,
}: HourlyTokensProps): React.JSX.Element {
  const {
    index,
    enter,
    leave,
  } = useActiveMark();
  const max = Plot.ceiling(Math.max(...values, 0));
  const points = values.map((value: number, i: number): PlotPoint => ({
    x: ((i + 0.5) / values.length) * 100,
    y: 100 - (value / max) * 100,
  }));
  const line = Plot.curve(points);
  const color = SeriesPaint.at(1);
  const active = index === null ? undefined : points[index];

  return (
    <div className='flex'>
      <div
        aria-hidden='true'
        className='flex flex-col justify-between pr-xsm text-right text-xs leading-none tabular-nums text-foreground-subtle'
        style={{ height }}>
        {[max, max / 2, 0].map((tick: number): React.JSX.Element => <span key={tick}>{Format.tokens(tick)}</span>)}
      </div>
      <div className='min-w-0 flex-1'>
        <div
          aria-label='Tokens per hour today'
          className='relative border-b-2 border-l-2 border-foreground'
          data-testid='tokens-chart'
          role='img'
          style={{ height }}
          onPointerLeave={leave}>
          <svg
            className='absolute inset-0 h-full w-full overflow-visible'
            preserveAspectRatio='none'
            viewBox='0 0 100 100'>
            <path
              d={`${line} L${points.at(-1)?.x ?? 0},100 L${points[0]?.x ?? 0},100 Z`}
              fill={color}
              opacity='0.14' />
            <path
              d={line}
              fill='none'
              stroke={color}
              strokeLinecap='round'
              strokeWidth='4'
              vectorEffect='non-scaling-stroke' />
          </svg>
          <div className='absolute inset-0 flex'>
            {values.map((_: number, i: number): React.JSX.Element => (
              <div
                key={i}
                className='h-full flex-1'
                onPointerEnter={(): void => enter(i)} />
            ))}
          </div>
          {active && index !== null && (
            <>
              <div
                className='pointer-events-none absolute inset-y-0 w-px bg-foreground-subtle'
                style={{ left: `${active.x}%` }} />
              <div
                className='pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface'
                style={{
                  left: `${active.x}%`,
                  top: `${active.y}%`,
                  background: color,
                }} />
              <ChartTip
                detail={`at ${String(index).padStart(2, '0')}:00`}
                value={Format.tokens(values[index] ?? 0)}
                x={active.x} />
            </>
          )}
        </div>
        <div
          aria-hidden='true'
          className='flex justify-between pt-1.5 text-xs text-foreground-subtle'>
          <span>00:00</span>
          <span>12:00</span>
          <span>23:00</span>
        </div>
      </div>
    </div>
  );
}

export default HourlyTokens;
