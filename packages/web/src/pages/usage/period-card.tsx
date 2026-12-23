// Packages
import React, { useRef } from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import { Format } from '../../helpers/format';
import { PaintStyle } from '../../helpers/paint';
import { UsageStats } from '../../helpers/usage-stats';
import { useCells } from '../../hooks/use-cells';
import DenseBarChart from '../../kit/charts/dense-bar-chart';
import KeyValues from '../../kit/key-values';
import TextBlock from '../../kit/text-block';

// Types
import type { Paint } from '../../helpers/paint';
import type { DayUsage } from '../../types/demo';

/**
 * Height of a card's chart, in lines.
 */
const CHART_HEIGHT = 6;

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
 * One period of spend: daily cost for as many days as fit the card's width,
 * two to a cell, with the period's days lit at the right; the period's
 * total and spend per active day; then token and rate stats across the
 * same width.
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
  const box = useRef<HTMLDivElement>(null);
  const { get } = useSettings();
  const cells = useCells(box, get('appearance.fontSize'));
  const bars = cells * 2;
  const stats = UsageStats.period(days, count);
  const recent = days.slice(Math.max(0, days.length - bars)).map((d: DayUsage): number => d.cost);
  const values = [...Array<number>(bars - recent.length).fill(0), ...recent];
  const lit = bars - Math.min(bars, count ?? days.length);

  return (
    <div
      ref={box}
      className='min-w-0'
      data-testid={testId}>
      <TextBlock
        aside={<span className='text-foreground-subtle'>{`${stats.activeDays}/${stats.days} active`}</span>}
        label={label}>
        {cells > 0
          ? (
            <DenseBarChart
              color={(_: number, i: number): Paint => (i >= lit ? color : 'track')}
              height={CHART_HEIGHT}
              testId={testId && `${testId}-chart`}
              tip={(v: number, i: number): string => `${Format.shortDate(UsageStats.dateOf(i, bars))}  ${Format.usd(v)}`}
              values={values} />
          )
          : <div style={{ height: `calc(var(--ql-cell-height) * ${CHART_HEIGHT})` }} />}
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
          width={cells || undefined} />
      </TextBlock>
    </div>
  );
}

export default PeriodCard;
