// Packages
import React from 'react';

// Local Imports
import { useActiveMark } from '../../hooks/use-active-mark';
import { SeriesPaint } from '../../components/ui/data/series-paint';
import ChartTip from './chart-tip';

/**
 * Props for the ActivityHeatmap component.
 */
interface ActivityHeatmapProps {
  /**
   * Activity by weekday (Monday first) then hour.
   */
  rows: number[][];

  /**
   * Plot height in px.
   */
  height: number;
}

/**
 * Row labels, Monday first.
 */
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Labels at every sixth hour.
 */
const HOURS = ['00', '06', '12', '18'];

/**
 * Hours in a row.
 */
const DAY = 24;

/**
 * The faintest lit cell's share of the full color, in percent, so one event
 * still stands out from none.
 */
const FAINTEST = 25;

/**
 * Background for a cell.
 *
 * @param {number} value - Cell value.
 * @param {number} max - Largest value in the chart.
 * @returns {string} CSS color.
 */
const cellColor = (value: number, max: number): string => {
  if (value === 0) {
    return 'var(--arw-fader-inset)';
  }
  const share = Math.round(FAINTEST + (value / max) * (100 - FAINTEST));
  return `color-mix(in oklab, ${SeriesPaint.at(2)} ${share}%, var(--arw-fader-inset))`;
};

/**
 * When agents are busy: one row per weekday, one cell per hour, brighter for
 * more.
 *
 * @param {ActivityHeatmapProps} props - Component props.
 * @returns {React.JSX.Element} The rendered chart.
 */
function ActivityHeatmap({
  rows,
  height,
}: ActivityHeatmapProps): React.JSX.Element {
  const {
    index,
    enter,
    leave,
  } = useActiveMark();
  const max = Math.max(...rows.flat(), 1);
  const day = index === null ? 0 : Math.floor(index / DAY);
  const hour = index === null ? 0 : index % DAY;

  return (
    <div className='grid grid-cols-[auto_minmax(0,1fr)] gap-x-xsm text-xs text-foreground-subtle'>
      <div
        aria-hidden='true'
        className='flex flex-col'
        style={{ height }}>
        {WEEKDAYS.map((label: string): React.JSX.Element => (
          <span
            key={label}
            className='flex flex-1 items-center'>
            {label}
          </span>
        ))}
      </div>
      <div
        aria-label='Agent activity by weekday and hour'
        className='relative flex flex-col'
        data-testid='activity-chart'
        role='img'
        style={{ height }}
        onPointerLeave={leave}>
        {rows.map((row: number[], r: number): React.JSX.Element => (
          <div
            key={WEEKDAYS[r]}
            className='flex min-h-0 flex-1'>
            {row.map((value: number, h: number): React.JSX.Element => (
              <div
                key={h}
                className='flex-1 p-px'
                onPointerEnter={(): void => enter(r * DAY + h)}>
                <div
                  className={`h-full rounded-sm ${index === r * DAY + h ? 'ring-2 ring-foreground' : ''}`.trim()}
                  style={{ background: cellColor(value, max) }} />
              </div>
            ))}
          </div>
        ))}
        {index !== null && (
          <ChartTip
            detail={`on ${WEEKDAYS[day]} at ${String(hour).padStart(2, '0')}:00`}
            value={String(rows[day]?.[hour] ?? 0)}
            x={((hour + 0.5) / DAY) * 100} />
        )}
      </div>
      <div
        aria-hidden='true'
        className='col-start-2 flex pt-1.5'>
        {HOURS.map((label: string): React.JSX.Element => (
          <span
            key={label}
            className='flex-1'>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default ActivityHeatmap;
