// Packages
import React from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import EmptyNote from '../../components/layout/empty-note';
import PeriodCard from './period-card';

// Types
import type { SettingValue } from '../../app/settings-schema';
import type { DemoUsage } from '../../types/demo';

/**
 * A period card: its id, label, and day count (all days when undefined).
 */
interface Period {
  /**
   * Stable id, used in test ids.
   */
  id: string;

  /**
   * Label.
   */
  label: string;

  /**
   * Days in the period.
   */
  count?: number;
}

/**
 * The second card's period for a `usage.periods.second` value: the last 90
 * days, month to date, or the last 30 days.
 *
 * @param {SettingValue | undefined} value - Setting value.
 * @returns {Period} Period.
 */
const secondPeriod = (value: SettingValue | undefined): Period => {
  if (value === '90d') {
    return { id: '90d', label: '90 days', count: 90 };
  }
  return value === 'mtd'
    ? { id: 'mtd', label: 'Month to date', count: new Date().getDate() }
    : { id: '30d', label: '30 days', count: 30 };
};

/**
 * Period cards, longest first: all time, the configured second period,
 * 14 days, and 7 days.
 *
 * @param {SettingValue | undefined} second - `usage.periods.second`.
 * @returns {Period[]} Periods.
 */
const periods = (second: SettingValue | undefined): Period[] => [
  { id: 'all-time', label: 'All time' },
  secondPeriod(second),
  { id: '14d', label: '14 days', count: 14 },
  { id: '7d', label: '7 days', count: 7 },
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
 * Usage overview: a card per period.
 *
 * @param {UsageOverviewProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tab.
 */
function UsageOverview({ data }: UsageOverviewProps): React.JSX.Element {
  const { get } = useSettings();
  const days = data.days ?? [];

  if (days.length === 0) {
    return <EmptyNote>No daily usage yet</EmptyNote>;
  }

  return (
    <div className='grid flex-1 grid-cols-1 gap-md lg:grid-cols-2 2xl:grid-cols-4'>
      {periods(get('usage.periods.second')).map((period: Period): React.JSX.Element => (
        <PeriodCard
          key={period.id}
          count={period.count}
          days={days}
          label={period.label}
          testId={`period-${period.id}`} />
      ))}
    </div>
  );
}

export default UsageOverview;
