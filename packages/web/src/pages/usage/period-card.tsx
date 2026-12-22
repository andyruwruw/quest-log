// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import { PaintStyle } from '../../helpers/paint';
import { UsageStats } from '../../helpers/usage-stats';
import DenseBarChart from '../../kit/charts/dense-bar-chart';
import KeyValues from '../../kit/key-values';
import TextBlock from '../../kit/text-block';

// Types
import type { Paint } from '../../helpers/paint';
import type { DayUsage } from '../../types/demo';

/**
 * Days of history drawn in every card's chart.
 */
const HISTORY = 90;

/**
 * Width of a card's chart and stats, in cells: two bars per cell.
 */
const WIDTH = HISTORY / 2;

/**
 * Props for the PeriodCard component.
 */
interface PeriodCardProps {
  /**
   * Label, such as `7d`.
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
   * Color of the period's bars and total.
   */
  color: Paint;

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
  color,
  testId,
}: PeriodCardProps): React.JSX.Element {
  const stats = UsageStats.period(days, count);
  const history = days.slice(-HISTORY).map((d: DayUsage): number => d.cost);
  const values = [...Array<number>(HISTORY - history.length).fill(0), ...history];
  const lit = HISTORY - Math.min(HISTORY, count ?? HISTORY);

  return (
    <div data-testid={testId}>
      <TextBlock
        aside={<span className='text-foreground-subtle'>{`${stats.activeDays}/${stats.days} active`}</span>}
        label={label}>
        <DenseBarChart
          color={(_: number, i: number): Paint => (i >= lit ? color : 'track')}
          testId={testId && `${testId}-chart`}
          tip={(v: number, i: number): string => `${Format.shortDate(UsageStats.dateOf(i, HISTORY))}  ${Format.usd(v)}`}
          values={values} />
        <div className='h-cell' />
        <div className='h-cell whitespace-pre'>
          <span {...PaintStyle.props(color)}>{Format.usd(stats.spend)}</span>
        </div>
        <div className='h-cell whitespace-pre text-foreground-muted'>
          {`${Format.usd(stats.spendPerActiveDay)} / active day`}
        </div>
        <div className='h-cell' />
        <KeyValues
          rows={[
            { label: 'tokens', value: Format.tokens(stats.tokens) },
            { label: 'tokens / active day', value: Format.tokens(stats.tokensPerActiveDay) },
            { label: 'cost / 1M tokens', value: Format.usd(stats.costPerMillion) },
            { label: 'cost / day', value: Format.usd(stats.spendPerDay) },
          ]}
          width={WIDTH} />
      </TextBlock>
    </div>
  );
}

export default PeriodCard;
