// Packages
import React from 'react';
import { useSearchParams } from 'react-router-dom';

// Local Imports
import { useSettings } from '../../app/settings-context';
import { Format } from '../../helpers/format';
import { PaintStyle } from '../../helpers/paint';
import ProgressBar from '../../kit/charts/progress-bar';
import TextBlock from '../../kit/text-block';
import TextLine from '../../kit/text-line';
import PeriodCard from './period-card';
import { UsagePeriods } from './usage-periods';
import WorkspaceTable from './workspace-table';

// Types
import type { SettingValue } from '../../app/settings-schema';
import type { Threshold } from '../../helpers/paint';
import type { DemoUsage } from '../../types/demo';
import type { Period } from './usage-periods';

/**
 * Limit colors: accent below 75%, warning to 90%, error beyond.
 */
const LIMIT_THRESHOLDS: Threshold[] = [
  { at: 0.75, color: 'warn' },
  { at: 0.9, color: 'error' },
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
 * Usage overview: this month against the limit, a card per period, then
 * every workspace over one period, the second card's by default.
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
  const periods = UsagePeriods.list(get('usage.periods.second'));
  const [params] = useSearchParams();
  const selected = periods.find((p: Period): boolean => p.id === params.get('period')) ?? periods[1];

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
            {periods.map((period: Period): React.JSX.Element => (
              <PeriodCard
                key={period.id}
                color={period.color}
                count={period.count}
                days={days}
                label={period.label}
                testId={`period-${period.id}`} />
            ))}
          </div>
        )
        : <TextLine>no daily usage yet</TextLine>}
      {data.workspaces && data.workspaces.length > 0 && selected && (
        <WorkspaceTable
          periods={periods}
          selected={selected}
          workspaces={data.workspaces} />
      )}
    </div>
  );
}

export default UsageOverview;
