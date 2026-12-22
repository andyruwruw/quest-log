// Packages
import React from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import { Format } from '../../helpers/format';
import { UsageStats } from '../../helpers/usage-stats';
import BarChart from '../../kit/charts/bar-chart';
import Heatmap from '../../kit/charts/heatmap';
import LineChart from '../../kit/charts/line-chart';
import Sparkline from '../../kit/charts/sparkline';
import KeyValues from '../../kit/key-values';
import TextBlock from '../../kit/text-block';
import TextLine from '../../kit/text-line';
import TextTable from '../../kit/text-table';

// Types
import type { Tone } from '../../helpers/format';
import type { TextColumn } from '../../kit/text-table';
import type {
  DayUsage,
  DemoUsage,
  UsageSummaryTile,
} from '../../types/demo';

/**
 * Days in the daily spend chart.
 */
const RECENT_DAYS = 14;

/**
 * Weekday labels for the activity heatmap, Monday first.
 */
const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/**
 * Hour labels for the activity heatmap.
 */
const HOURS = new Map<number, string>([
  [0, '00'],
  [6, '06'],
  [12, '12'],
  [18, '18'],
]);

/**
 * Spend columns: range, amount, tokens, change.
 */
const SPEND_COLUMNS: TextColumn<UsageSummaryTile>[] = [
  {
    key: 'label',
    label: 'range',
    text: (tile: UsageSummaryTile): string => tile.label.toLowerCase(),
    tone: (): Tone => 'muted',
  },
  {
    key: 'spend',
    label: 'spend',
    align: 'right',
    text: (tile: UsageSummaryTile): string => Format.usd(tile.spend),
  },
  {
    key: 'tokens',
    label: 'tokens',
    align: 'right',
    text: (tile: UsageSummaryTile): string => Format.tokens(tile.tokens),
    tone: (): Tone => 'muted',
  },
  {
    key: 'delta',
    label: 'change',
    align: 'right',
    text: (tile: UsageSummaryTile): string => Format.delta(tile.delta),
    tone: (tile: UsageSummaryTile): Tone => Format.deltaTone(tile.delta),
  },
];

/**
 * Props for the UsageInfo component.
 */
interface UsageInfoProps {
  /**
   * Usage data.
   */
  data: DemoUsage;
}

/**
 * Day-of-month labels for the last `count` days ending today.
 *
 * @param {number} count - Number of days.
 * @returns {string[]} Labels, oldest first.
 */
const dayLabels = (count: number): string[] => Array.from({ length: count }, (_: unknown, i: number): string => {
  const day = new Date();
  day.setDate(day.getDate() - (count - 1 - i));
  return String(day.getDate()).padStart(2, '0');
});

/**
 * Tip text for a day's spend in a run of `count` days ending today.
 *
 * @param {number} count - Days in the run.
 * @returns {(value: number, index: number) => string} Tip function.
 */
const dayTip = (count: number): (value: number, index: number) => string => (value: number, index: number): string => `${Format.shortDate(UsageStats.dateOf(index, count))}  ${Format.usd(value)}`;

/**
 * Usage detail: recent daily spend, tokens today, weekly activity, the
 * spend summary, and where the numbers come from.
 *
 * @param {UsageInfoProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tab.
 */
function UsageInfo({ data }: UsageInfoProps): React.JSX.Element {
  const { get } = useSettings();
  const days = data.days ?? [];
  const daily = days.slice(-RECENT_DAYS).map((d: DayUsage): number => d.cost);
  const hourly = data.hourlyTokens ?? [];
  const activity = data.activity ?? [];
  const all = UsageStats.period(days);
  const usd = (v: number): string => `$${Math.round(v)}`;

  return (
    <div>
      <div className='grid grid-cols-3 gap-cells-4'>
        <TextBlock label='daily spend'>
          {daily.length > 0
            ? (
              <BarChart
                format={usd}
                labels={dayLabels(daily.length)}
                testId='daily-chart'
                tip={dayTip(daily.length)}
                values={daily} />
            )
            : <TextLine>no daily spend yet</TextLine>}
        </TextBlock>
        <TextBlock label='tokens today'>
          {hourly.length > 0
            ? (
              <LineChart
                ends={['00:00', '23:00']}
                format={Format.tokens}
                testId='tokens-chart'
                values={hourly} />
            )
            : <TextLine>no tokens today yet</TextLine>}
        </TextBlock>
        <TextBlock label='activity'>
          {activity.length > 0
            ? (
              <Heatmap
                columnLabels={HOURS}
                rowLabels={WEEKDAYS}
                rows={activity}
                testId='activity-chart' />
            )
            : <TextLine>no activity yet</TextLine>}
        </TextBlock>
      </div>
      <div className='grid grid-cols-3 gap-cells-4'>
        <TextBlock label='spend'>
          <TextTable
            boxed
            header
            columns={SPEND_COLUMNS}
            rowKey={(tile: UsageSummaryTile): string => tile.range}
            rows={data.summary} />
          {daily.length > 0 && (
            <div className='flex h-cell whitespace-pre'>
              <span className='text-foreground-muted'>
                {`${daily.length}d  `}
              </span>
              <Sparkline
                testId='spark'
                tip={dayTip(daily.length)}
                values={daily} />
            </div>
          )}
        </TextBlock>
        <TextBlock label='sources'>
          <KeyValues
            rows={[
              { label: 'limit from', value: String(get('usage.limit.source')) },
              { label: 'plugin limit', value: data.limit?.plugin === undefined ? '·' : Format.usd(data.limit.plugin) },
              { label: 'server limit', value: data.limit?.server === undefined ? '·' : Format.usd(data.limit.server) },
              { label: 'days tracked', value: String(all.days) },
              { label: 'active days', value: String(all.activeDays) },
            ]}
            width={40} />
        </TextBlock>
      </div>
    </div>
  );
}

export default UsageInfo;
