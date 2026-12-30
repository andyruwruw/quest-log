// Packages
import React from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import { Format } from '../../helpers/format';
import { UsageStats } from '../../helpers/usage-stats';
import EmptyNote from '../../components/layout/empty-note';
import ColumnChart from '../../components/ui/data/column-chart';
import ActivityHeatmap from './activity-heatmap';
import HourlyTokens from './hourly-tokens';
import InfoCard from './info-card';
import KeyValues from './key-values';

// Types
import type { ColumnDatum } from '../../components/ui/data/column-chart';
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
 * Height of each chart's plot, in px.
 */
const PLOT_HEIGHT = 410;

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
 * One column per day, labelled with the day of the month.
 *
 * @param {DayUsage[]} days - Days, oldest first, the last entry today.
 * @returns {ColumnDatum[]} Columns.
 */
const dayColumns = (days: DayUsage[]): ColumnDatum[] => days.map((day: DayUsage, i: number): ColumnDatum => ({
  label: String(UsageStats.dateOf(i, days.length).getDate()).padStart(2, '0'),
  value: day.cost,
}));

/**
 * Dollars, without cents when there are none, so axis labels stay short.
 *
 * @param {number} value - Amount in USD.
 * @returns {string} Formatted amount.
 */
const shortUsd = (value: number): string => (Number.isInteger(value) ? `$${value}` : Format.usd(value));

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
  const recent = days.slice(-RECENT_DAYS);
  const hourly = data.hourlyTokens ?? [];
  const activity = data.activity ?? [];
  const all = UsageStats.period(days);

  return (
    <div className='grid flex-1 grid-cols-1 gap-md lg:grid-cols-2 2xl:grid-cols-4'>
      <InfoCard title='Daily spend'>
        {recent.length > 0
          ? (
            <ColumnChart
              data={dayColumns(recent)}
              formatValue={shortUsd}
              height={PLOT_HEIGHT}
              label={`Spend per day, last ${recent.length} days`}
              valueLabel='spent' />
          )
          : <EmptyNote>No daily spend yet</EmptyNote>}
      </InfoCard>
      <InfoCard title='Tokens today'>
        {hourly.length > 0
          ? (
            <HourlyTokens
              height={PLOT_HEIGHT}
              values={hourly} />
          )
          : <EmptyNote>No tokens today yet</EmptyNote>}
      </InfoCard>
      <InfoCard title='Activity'>
        {activity.length > 0
          ? (
            <ActivityHeatmap
              height={PLOT_HEIGHT}
              rows={activity} />
          )
          : <EmptyNote>No activity yet</EmptyNote>}
      </InfoCard>
      <div className='grid gap-md'>
        <InfoCard title='Spend'>
          <table className='w-full border-collapse text-right text-lg tabular-nums'>
            <thead className='text-sm text-foreground-subtle'>
              <tr>
                <th className='p-0 text-left font-normal'>Range</th>
                <th className='p-0 font-normal'>Spend</th>
                <th className='p-0 font-normal'>Tokens</th>
                <th className='p-0 font-normal'>Change</th>
              </tr>
            </thead>
            <tbody>
              {data.summary.map((tile: UsageSummaryTile): React.JSX.Element => (
                <tr key={tile.range}>
                  <td className='px-0 py-xxsm text-left text-foreground-muted'>{tile.label}</td>
                  <td className='p-0 font-bold'>{Format.usd(tile.spend)}</td>
                  <td className='p-0 text-foreground-muted'>{Format.tokens(tile.tokens)}</td>
                  <td className={`p-0 ${Format.tone(Format.deltaTone(tile.delta))}`}>{Format.delta(tile.delta)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </InfoCard>
        <InfoCard title='Sources'>
          <KeyValues
            rows={[
              { label: 'Limit from', value: String(get('usage.limit.source')) },
              { label: 'Plugin limit', value: data.limit?.plugin === undefined ? '·' : Format.usd(data.limit.plugin) },
              { label: 'Server limit', value: data.limit?.server === undefined ? '·' : Format.usd(data.limit.server) },
              { label: 'Days tracked', value: String(all.days) },
              { label: 'Active days', value: String(all.activeDays) },
            ]} />
        </InfoCard>
      </div>
    </div>
  );
}

export default UsageInfo;
