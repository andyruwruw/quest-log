// Packages
import React, { useRef } from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import { Format } from '../../helpers/format';
import { Items } from '../../helpers/items';
import { UsageStats } from '../../helpers/usage-stats';
import { useCells } from '../../hooks/use-cells';
import DenseBarChart from '../../kit/charts/dense-bar-chart';
import KeyValues from '../../kit/key-values';
import TextBlock from '../../kit/text-block';
import TextLine from '../../kit/text-line';
import TextTable from '../../kit/text-table';

// Types
import type { Item } from '@quest-log/sdk';
import type { Tone } from '../../helpers/format';
import type { Paint } from '../../helpers/paint';
import type { TextColumn } from '../../kit/text-table';
import type { DayUsage } from '../../types/demo';

/**
 * Days lit in the spend chart and totalled on its title line.
 */
const RECENT = 30;

/**
 * Height of the spend chart, in lines.
 */
const CHART_HEIGHT = 4;

/**
 * Shelf columns: kind, title, pinned.
 */
const SHELF_COLUMNS: TextColumn<Item>[] = [
  {
    key: 'kind',
    width: 8,
    text: (item: Item): string => item.kind,
    tone: (item: Item): Tone => Format.kindTone(item.kind),
  },
  {
    key: 'title',
    width: 'fill',
    text: (item: Item): string => item.title,
  },
  {
    key: 'pinned',
    width: 6,
    text: (item: Item): string => (item.pinned ? 'pinned' : ''),
    tone: (): Tone => 'accent',
  },
];

/**
 * Props for the ProjectAside component.
 */
interface ProjectAsideProps {
  /**
   * The project's daily spend, oldest first, when the usage source has it.
   */
  days?: DayUsage[];

  /**
   * The project's artifacts and panels, newest first.
   */
  shelf: Item[];
}

/**
 * The column beside a project's tabs: its daily spend for as many days as
 * fit the column, two to a cell, with the last 30 lit, then its shelf of
 * artifacts and panels.
 *
 * @param {ProjectAsideProps} props - Component props.
 * @returns {React.JSX.Element} The rendered column.
 */
function ProjectAside({
  days,
  shelf,
}: ProjectAsideProps): React.JSX.Element {
  const box = useRef<HTMLDivElement>(null);
  const { get } = useSettings();
  const cells = useCells(box, get('appearance.fontSize'));
  const bars = cells * 2;
  const history = (days ?? []).slice(Math.max(0, (days ?? []).length - bars)).map((d: DayUsage): number => d.cost);
  const values = [...Array<number>(bars - history.length).fill(0), ...history];
  const recent = UsageStats.period(days ?? [], RECENT);

  return (
    <div
      ref={box}
      className='min-w-0'>
      <TextBlock
        aside={days && <span className='text-foreground'>{`${Format.usd(recent.spend)} ${RECENT}d`}</span>}
        label='spend'>
        {days
          ? (
            <>
              {cells > 0
                ? (
                  <DenseBarChart
                    color={(_: number, i: number): Paint => (i >= bars - RECENT ? 'accent' : 'track')}
                    height={CHART_HEIGHT}
                    testId='project-spend'
                    tip={(v: number, i: number): string => `${Format.shortDate(UsageStats.dateOf(i, bars))}  ${Format.usd(v)}`}
                    values={values} />
                )
                : <div style={{ height: `calc(var(--ql-cell-height) * ${CHART_HEIGHT})` }} />}
              <div className='h-cell' />
              <KeyValues
                rows={[
                  { label: '7d', value: Format.usd(UsageStats.period(days, 7).spend) },
                  { label: 'all time', value: Format.usd(UsageStats.period(days).spend) },
                  { label: `active days, ${RECENT}d`, value: `${recent.activeDays}/${recent.days}` },
                  { label: 'cost / active day', value: Format.usd(recent.spendPerActiveDay) },
                ]}
                width={cells || undefined} />
            </>
          )
          : <TextLine>no spend data for this project</TextLine>}
      </TextBlock>
      <TextBlock
        aside={<span className='text-foreground-subtle'>{String(shelf.length)}</span>}
        label='shelf'>
        {shelf.length > 0
          ? (
            <TextTable
              columns={SHELF_COLUMNS}
              rowKey={(item: Item): string => item.id}
              rows={shelf}
              testId='shelf-row'
              onActivate={Items.open} />
          )
          : <TextLine>nothing on the shelf</TextLine>}
      </TextBlock>
    </div>
  );
}

export default ProjectAside;
