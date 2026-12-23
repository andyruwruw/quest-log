// Packages
import React from 'react';
import { Link } from 'react-router-dom';

// Local Imports
import { Charts } from '../../helpers/charts';
import { Format } from '../../helpers/format';
import { PaintStyle } from '../../helpers/paint';
import { UsageStats } from '../../helpers/usage-stats';
import TextBlock from '../../kit/text-block';
import TextTable from '../../kit/text-table';

// Types
import type { Segment } from '../../helpers/glyphs';
import type { Paint } from '../../helpers/paint';
import type { PeriodStats } from '../../helpers/usage-stats';
import type { TextColumn } from '../../kit/text-table';
import type {
  DayUsage,
  WorkspaceUsage,
} from '../../types/demo';
import type { Period } from './usage-periods';

/**
 * Most days drawn in a row's daily trend.
 */
const TREND_DAYS = 30;

/**
 * One workspace's line in the table.
 */
interface WorkspaceRow {
  /**
   * Workspace name.
   */
  name: string;

  /**
   * Stats over the period.
   */
  stats: PeriodStats;

  /**
   * Fraction of the period's spend across all workspaces.
   */
  share: number;

  /**
   * Daily cost over the last days of the period, oldest first.
   */
  trend: number[];
}

/**
 * Props for the WorkspaceTable component.
 */
interface WorkspaceTableProps {
  /**
   * Workspaces with daily usage.
   */
  workspaces: WorkspaceUsage[];

  /**
   * Periods to switch between.
   */
  periods: Period[];

  /**
   * Period the table covers.
   */
  selected: Period;
}

/**
 * Rows for a period, highest spend first.
 *
 * @param {WorkspaceUsage[]} workspaces - Workspaces.
 * @param {Period} period - Period.
 * @returns {WorkspaceRow[]} Rows.
 */
const rowsFor = (workspaces: WorkspaceUsage[], period: Period): WorkspaceRow[] => {
  const stats = workspaces.map((ws: WorkspaceUsage): PeriodStats => UsageStats.period(ws.days, period.count));
  const total = stats.reduce((sum: number, s: PeriodStats): number => sum + s.spend, 0);
  return workspaces
    .map((ws: WorkspaceUsage, i: number): WorkspaceRow => {
      const s = stats[i] ?? UsageStats.period([]);
      return {
        name: ws.name,
        stats: s,
        share: total > 0 ? s.spend / total : 0,
        trend: ws.days.slice(-Math.min(TREND_DAYS, s.days)).map((d: DayUsage): number => d.cost),
      };
    })
    .sort((a: WorkspaceRow, b: WorkspaceRow): number => b.stats.spend - a.stats.spend || a.name.localeCompare(b.name));
};

/**
 * Columns for a period: name, daily trend, spend and share, active days,
 * then the same rates as the period cards. Idle workspaces read dim.
 *
 * @param {Period} period - Period.
 * @param {number} trendWidth - Trend width in cells.
 * @returns {TextColumn<WorkspaceRow>[]} Columns.
 */
const columns = (period: Period, trendWidth: number): TextColumn<WorkspaceRow>[] => {
  const dim = (fallback: Paint): (row: WorkspaceRow) => Paint => (row: WorkspaceRow): Paint => (row.stats.spend > 0 ? fallback : 'subtle');
  const stat = (key: string, label: string, text: (s: PeriodStats) => string): TextColumn<WorkspaceRow> => ({
    key,
    label,
    align: 'right',
    text: (row: WorkspaceRow): string => text(row.stats),
    color: dim('plain'),
  });
  return [
    {
      key: 'name',
      label: 'workspace',
      text: (row: WorkspaceRow): string => row.name,
      color: dim('plain'),
    },
    {
      key: 'trend',
      label: 'daily',
      width: trendWidth,
      text: (): string => '',
      segments: (row: WorkspaceRow): Segment[] => Charts.spark(row.trend, { color: period.color }),
      solid: true,
    },
    {
      key: 'spend',
      label: 'spend',
      align: 'right',
      text: (row: WorkspaceRow): string => Format.usd(row.stats.spend),
      color: dim(period.color),
    },
    {
      key: 'share',
      label: 'share',
      align: 'right',
      text: (row: WorkspaceRow): string => `${Math.round(row.share * 100)}%`,
      color: dim('muted'),
    },
    {
      key: 'active',
      label: 'active',
      align: 'right',
      text: (row: WorkspaceRow): string => `${row.stats.activeDays}/${row.stats.days}`,
      color: dim('muted'),
    },
    stat('perActiveDay', 'spend / active day', (s: PeriodStats): string => Format.usd(s.spendPerActiveDay)),
    stat('tokens', 'tokens', (s: PeriodStats): string => Format.tokens(s.tokens)),
    stat('tokensPerActiveDay', 'tokens / active day', (s: PeriodStats): string => Format.tokens(s.tokensPerActiveDay)),
    stat('costPerMillion', 'cost / 1M tokens', (s: PeriodStats): string => Format.usd(s.costPerMillion)),
    stat('perDay', 'cost / day', (s: PeriodStats): string => Format.usd(s.spendPerDay)),
  ];
};

/**
 * Every workspace's spend and rates over one period, with the periods to
 * switch between on the title line. The period lives in the URL as
 * `?period=`.
 *
 * @param {WorkspaceTableProps} props - Component props.
 * @returns {React.JSX.Element} The rendered table.
 */
function WorkspaceTable({
  workspaces,
  periods,
  selected,
}: WorkspaceTableProps): React.JSX.Element {
  const rows = rowsFor(workspaces, selected);
  const trendWidth = Math.max(0, ...rows.map((row: WorkspaceRow): number => row.trend.length));

  return (
    <TextBlock
      aside={(
        <span data-tabs>
          {periods.map((period: Period, i: number): React.JSX.Element => {
            const active = period.id === selected.id;
            return (
              <React.Fragment key={period.id}>
                {i > 0 && '  '}
                <Link
                  replace
                  aria-current={active ? 'true' : undefined}
                  data-row
                  data-tab
                  data-testid={`period-tab-${period.id}`}
                  tabIndex={-1}
                  to={{ search: `?period=${period.id}` }}
                  {...(active ? PaintStyle.props(period.color) : { className: 'text-foreground-subtle' })}>
                  {period.label}
                </Link>
              </React.Fragment>
            );
          })}
        </span>
      )}
      label='workspaces'>
      <TextTable
        header
        columns={columns(selected, trendWidth)}
        rowKey={(row: WorkspaceRow): string => row.name}
        rows={rows}
        testId='workspace-row' />
    </TextBlock>
  );
}

export default WorkspaceTable;
