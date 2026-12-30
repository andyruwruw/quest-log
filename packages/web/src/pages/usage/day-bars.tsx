// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import { UsageStats } from '../../helpers/usage-stats';
import { useActiveMark } from '../../hooks/use-active-mark';
import { SeriesPaint } from '../../components/ui/data/series-paint';
import ChartTip from './chart-tip';

/**
 * Props for the DayBars component.
 */
interface DayBarsProps {
  /**
   * Accessible name.
   */
  label: string;

  /**
   * Spend per day, oldest first, the last entry today.
   */
  values: number[];

  /**
   * How many of the newest days to light.
   */
  lit: number;

  /**
   * Test id.
   */
  testId?: string;
}

/**
 * Many days of spend as thin bars with no axis, the newest ones lit.
 *
 * @param {DayBarsProps} props - Component props.
 * @returns {React.JSX.Element} The rendered chart.
 */
function DayBars({
  label,
  values,
  lit,
  testId,
}: DayBarsProps): React.JSX.Element {
  const {
    index,
    enter,
    leave,
  } = useActiveMark();
  const max = Math.max(...values, 1);
  const firstLit = values.length - lit;

  return (
    <div
      aria-label={label}
      className='relative h-[8.5rem]'
      data-testid={testId}
      role='img'
      onPointerLeave={leave}>
      <div className='flex h-full'>
        {values.map((value: number, i: number): React.JSX.Element => (
          <div
            key={i}
            className='flex h-full flex-1 items-end pr-0.5'
            onPointerEnter={(): void => enter(i)}>
            <div
              className={`w-full rounded-t-sm ${i >= firstLit ? 'bg-[image:var(--arw-fader-mold)]' : ''} ${index === i ? 'brightness-150' : ''}`}
              style={{
                height: `${(value / max) * 100}%`,
                backgroundColor: i >= firstLit ? SeriesPaint.at(0) : 'var(--arw-border)',
              }} />
          </div>
        ))}
      </div>
      {index !== null && (
        <ChartTip
          detail={`on ${Format.shortDate(UsageStats.dateOf(index, values.length))}`}
          value={Format.usd(values[index] ?? 0)}
          x={((index + 0.5) / values.length) * 100} />
      )}
    </div>
  );
}

export default DayBars;
