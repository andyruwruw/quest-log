// Packages
import React from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import { Format } from '../../helpers/format';
import { PaintStyle } from '../../helpers/paint';
import ProgressBar from '../../kit/charts/progress-bar';
import TextBlock from '../../kit/text-block';
import TextLine from '../../kit/text-line';
import PeriodCard from './period-card';

// Types
import type { SettingValue } from '../../app/settings-schema';
import type {
  Paint,
  Threshold,
} from '../../helpers/paint';
import type { DemoUsage } from '../../types/demo';

/**
 * Limit colors: accent below 75%, warning to 90%, error beyond.
 */
const LIMIT_THRESHOLDS: Threshold[] = [
  { at: 0.75, color: 'warn' },
  { at: 0.9, color: 'error' },
];

/**
 * A period card: its label, day count (all days when undefined), and color.
 */
interface Period {
  /**
   * Label.
   */
  label: string;

  /**
   * Days in the period.
   */
  count?: number;

  /**
   * Bar and total color.
   */
  color: Paint;
}

/**
 * The second card's period for a `usage.periods.second` value: the last 90
 * days, month to date, or the last 30 days.
 *
 * @param {SettingValue | undefined} value - Setting value.
 * @returns {Omit<Period, 'color'>} Label and day count.
 */
const secondPeriod = (value: SettingValue | undefined): Omit<Period, 'color'> => {
  if (value === '90d') {
    return { label: '90d', count: 90 };
  }
  return value === 'mtd' ? { label: 'mtd', count: new Date().getDate() } : { label: '30d', count: 30 };
};

/**
 * Period cards, longest first: all time, the configured second period,
 * 14 days, and 7 days.
 *
 * @param {SettingValue | undefined} second - `usage.periods.second`.
 * @returns {Period[]} Periods.
 */
const periods = (second: SettingValue | undefined): Period[] => [
  { label: 'all time', color: '#a78bfa' },
  { ...secondPeriod(second), color: '#4ade80' },
  { label: '14d', count: 14, color: '#60a5fa' },
  { label: '7d', count: 7, color: '#f472b6' },
];

/**
 * Props for the UsageOverview component.
 */
interface UsageOverviewProps {
  /**
   * Usage data.
   */
  data: DemoUsage;
}

/**
 * The monthly limit for the chosen source, or undefined when that source
 * gives none.
 *
 * @param {DemoUsage} data - Usage data.
 * @param {SettingValue | undefined} source - `manual`, `plugin`, or `server`.
 * @param {SettingValue | undefined} amount - Manual amount.
 * @returns {number | undefined} Limit in USD.
 */
const limitFor = (data: DemoUsage, source: SettingValue | undefined, amount: SettingValue | undefined): number | undefined => {
  if (source === 'manual') {
    return typeof amount === 'number' ? amount : undefined;
  }
  return source === 'server' ? data.limit?.server : data.limit?.plugin;
};

/**
 * Usage overview: this month against the limit, then a card per period.
 *
 * @param {UsageOverviewProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tab.
 */
function UsageOverview({ data }: UsageOverviewProps): React.JSX.Element {
  const { get } = useSettings();
  const source = String(get('usage.limit.source'));
  const limit = limitFor(data, source, get('usage.limit.amount'));
  const spent = data.budget.spent;
  const ratio = limit && limit > 0 ? spent / limit : 1;
  const days = data.days ?? [];

  return (
    <div>
      {get('usage.limit.enabled') !== false && (
        <TextBlock
          aside={limit === undefined
            ? <span className='text-foreground-subtle'>{`no limit from ${source}`}</span>
            : (
              <span data-testid='limit-text'>
                <span className='text-foreground'>{`${Format.usd(spent)}/${Format.usd(limit)}`}</span>
                <span {...PaintStyle.props(PaintStyle.pick(ratio, LIMIT_THRESHOLDS, 'accent'))}>
                  {` (${Math.round(ratio * 100)}%)`}
                </span>
              </span>
            )}
          label='this month'>
          {limit !== undefined && (
            <ProgressBar
              max={limit}
              testId='limit'
              thresholds={LIMIT_THRESHOLDS}
              value={spent} />
          )}
        </TextBlock>
      )}
      {days.length > 0
        ? (
          <div className='grid grid-cols-4 gap-cells-4'>
            {periods(get('usage.periods.second')).map((period: Period): React.JSX.Element => (
              <PeriodCard
                key={period.label}
                color={period.color}
                count={period.count}
                days={days}
                label={period.label}
                testId={`period-${period.label.replace(' ', '-')}`} />
            ))}
          </div>
        )
        : <TextLine>no daily usage yet</TextLine>}
    </div>
  );
}

export default UsageOverview;
