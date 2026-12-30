// Packages
import React, {
  useId,
  useState,
} from 'react';

// Local Imports
import { SeriesPaint } from './series-paint';

/**
 * One slice of a RingChart.
 */
export interface RingSegment {
  /**
   * Slice name, shown in the legend.
   */
  label: string;

  /**
   * Slice amount.
   */
  value: number;

  /**
   * CSS color. Defaults to the theme's series color for this position.
   */
  color?: string;
}

/**
 * Props for the RingChart component.
 */
export interface RingChartProps {
  /**
   * The slices, in order. Best at 2 to 4.
   */
  segments: RingSegment[];

  /**
   * Accessible name for the chart.
   */
  label: string;

  /**
   * Headline figure in the middle of the ring.
   */
  value?: string;

  /**
   * Unit set lighter after `value`.
   */
  unit?: string;

  /**
   * Formats legend amounts. Defaults to grouped digits.
   */
  formatValue?: (value: number) => string;

  /**
   * Ring diameter in px. Defaults to 176.
   */
  size?: number;

  /**
   * Optional extra class names.
   */
  className?: string;
}

const RADIUS = 42;

const THICKNESS = 14;

const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Space between slices, in viewBox units.
 */
const GAP = 1.2;

/**
 * Molded ring chart for a part-to-whole split, with a headline figure in the
 * middle. The legend carries every amount, so hovering a slice or its row only
 * dims the others.
 *
 * @param {RingChartProps} props - Component props.
 * @returns {React.JSX.Element} The rendered chart.
 */
function RingChart({
  segments,
  label,
  value,
  unit,
  formatValue = (v: number): string => v.toLocaleString(),
  size = 176,
  className = '',
}: RingChartProps): React.JSX.Element {
  const moldId = useId();
  const [active, setActive] = useState<number | null>(null);
  const total = segments.reduce((sum: number, s: RingSegment): number => sum + s.value, 0);
  const gap = segments.filter((s: RingSegment): boolean => s.value > 0).length > 1 ? GAP : 0;

  let offset = 0;
  const arcs = segments.map((s: RingSegment, i: number) => {
    const length = total > 0 ? (s.value / total) * CIRCUMFERENCE : 0;
    const arc = {
      color: s.color ?? SeriesPaint.at(i),
      dash: Math.max(length - gap, 0),
      start: offset,
    };
    offset += length;
    return arc;
  });

  return (
    <div className={`flex flex-col items-center gap-md ${className}`.trim()}>
      <div
        className='relative'
        style={{
          width: size,
          height: size,
        }}>
        <svg
          viewBox='0 0 100 100'
          className='h-full w-full'
          role='img'
          aria-label={label}>
          <defs>
            <linearGradient
              id={moldId}
              x1='0'
              y1='0'
              x2='0'
              y2='1'>
              <stop
                offset='0'
                stopColor='white'
                stopOpacity='0.16' />
              <stop
                offset='0.5'
                stopColor='white'
                stopOpacity='0' />
              <stop
                offset='1'
                stopColor='black'
                stopOpacity='0.16' />
            </linearGradient>
          </defs>
          {arcs.map((arc, i: number): React.JSX.Element => (
            <circle
              key={segments[i]?.label}
              cx='50'
              cy='50'
              r={RADIUS}
              fill='none'
              stroke={arc.color}
              strokeWidth={THICKNESS}
              strokeDasharray={`${arc.dash} ${CIRCUMFERENCE - arc.dash}`}
              strokeDashoffset={-arc.start}
              transform='rotate(-90 50 50)'
              className={`transition-opacity duration-150 ${active !== null && active !== i ? 'opacity-30' : ''}`.trim()}
              onPointerEnter={(): void => setActive(i)}
              onPointerLeave={(): void => setActive(null)} />
          ))}
          <circle
            cx='50'
            cy='50'
            r={RADIUS}
            fill='none'
            stroke={`url(#${moldId})`}
            strokeWidth={THICKNESS}
            className='pointer-events-none' />
        </svg>
        {value && (
          <div className='pointer-events-none absolute inset-0 flex items-center justify-center'>
            <span className='text-2xl font-bold tracking-tight text-foreground'>
              {value}
              {unit && <span className='ml-0.5 text-base font-normal text-foreground-muted'>{unit}</span>}
            </span>
          </div>
        )}
      </div>
      <ul className='flex flex-col gap-xxsm text-sm'>
        {segments.map((s: RingSegment, i: number): React.JSX.Element => (
          <li
            key={s.label}
            className={`flex items-center gap-xsm transition-opacity duration-150 ${active !== null && active !== i ? 'opacity-40' : ''}`.trim()}
            onPointerEnter={(): void => setActive(i)}
            onPointerLeave={(): void => setActive(null)}>
            <span
              className='h-2.5 w-2.5 shrink-0 rounded-sm'
              style={{ background: arcs[i]?.color }}
              aria-hidden='true' />
            <span className='font-bold text-foreground'>{formatValue(s.value)}</span>
            <span className='text-foreground-muted'>{s.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default RingChart;
