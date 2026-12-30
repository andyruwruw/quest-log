// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import { UsageStats } from '../../helpers/usage-stats';
import Card from '../../components/ui/primitives/card';
import DayBars from './day-bars';
import KeyValues from './key-values';

// Types
import type { DayUsage } from '../../types/demo';

/**
 * Days of history drawn in every card's chart.
 */
const HISTORY = 90;

/**
 * Props for the PeriodCard component.
 */
interface PeriodCardProps {
  /**
   * Label, such as `7 days`.
   */
  label: string;

  /**
   * Days, oldest first, the last entry today.
   */
  days: DayUsage[];

  /**
   * Days in the period, or undefined for all of them.
   */
  count?: number;

  /**
   * Test id.
   */
  testId?: string;
}

/**
 * One period of spend: the last 90 days of daily cost with the period's
 * days lit at the right, the period's total and spend per active day, then
 * token and rate stats.
 *
 * @param {PeriodCardProps} props - Component props.
 * @returns {React.JSX.Element} The rendered card.
 */
function PeriodCard({
  label,
  days,
  count,
  testId,
}: PeriodCardProps): React.JSX.Element {
  const stats = UsageStats.period(days, count);
  const history = days.slice(-HISTORY).map((d: DayUsage): number => d.cost);
  const values = [...Array<number>(HISTORY - history.length).fill(0), ...history];

  return (
    <Card className='p-lg'>
      <div
        className='flex h-full flex-col justify-between gap-md'
        data-testid={testId}>
        <div className='flex items-baseline justify-between'>
          <h2 className='m-0 text-2xl'>
            {label}
          </h2>
          <span className='text-sm text-foreground-subtle'>
            {`${stats.activeDays}/${stats.days} active`}
          </span>
        </div>
        <DayBars
          label={`Spend per day over the last ${HISTORY} days, with ${label.toLowerCase()} lit`}
          lit={Math.min(HISTORY, count ?? HISTORY)}
          testId={testId && `${testId}-chart`}
          values={values} />
        <div className='flex items-baseline justify-between'>
          <span className='text-4xl font-bold tracking-tight'>
            {Format.usd(stats.spend)}
          </span>
          <span className='text-base text-foreground-muted'>
            {`${Format.usd(stats.spendPerActiveDay)} / active day`}
          </span>
        </div>
        <KeyValues
          rows={[
            { label: 'Tokens', value: Format.tokens(stats.tokens) },
            { label: 'Tokens / active day', value: Format.tokens(stats.tokensPerActiveDay) },
            { label: 'Cost / 1M tokens', value: Format.usd(stats.costPerMillion) },
            { label: 'Cost / day', value: Format.usd(stats.spendPerDay) },
          ]} />
      </div>
    </Card>
  );
}

export default PeriodCard;
