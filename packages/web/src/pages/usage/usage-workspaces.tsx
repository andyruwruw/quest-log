// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import RingChart from '../../components/ui/data/ring-chart';
import { SeriesPaint } from '../../components/ui/data/series-paint';
import Card from '../../components/ui/primitives/card';

// Types
import type { RingSegment } from '../../components/ui/data/ring-chart';
import type {
  DemoUsage,
  QuestSpend,
} from '../../types/demo';

/**
 * Ring diameter in px.
 */
const RING_SIZE = 320;

/**
 * Props for the UsageWorkspaces component.
 */
interface UsageWorkspacesProps {
  /**
   * Usage data.
   */
  data: DemoUsage;
}

/**
 * Spend by workspace: a ring of shares beside a bar per workspace, in
 * matching colors.
 *
 * @param {UsageWorkspacesProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tab.
 */
function UsageWorkspaces({ data }: UsageWorkspacesProps): React.JSX.Element {
  const spends = data.byQuest.map((row: QuestSpend): number => row.spend);
  const total = spends.reduce((sum: number, v: number): number => sum + v, 0);
  const max = Math.max(...spends, 0);

  return (
    <div className='grid flex-1 grid-cols-1 gap-md 2xl:grid-cols-[1fr_2.4fr]'>
      <Card className='flex items-center justify-center p-lg'>
        <RingChart
          className='!flex-row !gap-xxl [&_li]:text-lg'
          formatValue={Format.usd}
          label='Spend by workspace'
          segments={data.byQuest.map((row: QuestSpend): RingSegment => ({ label: row.quest, value: row.spend }))}
          size={RING_SIZE}
          value={Format.usd(total)} />
      </Card>
      <Card className='flex flex-col divide-y divide-divider px-xl'>
        {data.byQuest.map((row: QuestSpend, i: number): React.JSX.Element => (
          <div
            key={row.quest}
            className='grid min-h-[4rem] flex-1 grid-cols-[9rem_minmax(0,1fr)_5rem_3rem] items-center gap-xl tabular-nums'
            data-testid='workspace-row'>
            <span className='truncate text-2xl font-medium'>
              {row.quest}
            </span>
            <div className='flex h-5 rounded-full border border-[color:var(--arw-fader-edge)] bg-[color:var(--arw-fader-inset)] p-px'>
              <div
                className='h-full rounded-full bg-[image:var(--arw-fader-mold)]'
                style={{
                  width: `${max > 0 ? (row.spend / max) * 100 : 0}%`,
                  backgroundColor: SeriesPaint.at(i),
                }} />
            </div>
            <span className='text-right text-2xl font-bold'>
              {Format.usd(row.spend)}
            </span>
            <span className='text-right text-xl text-foreground-muted'>
              {`${Math.round(total > 0 ? (row.spend / total) * 100 : 0)}%`}
            </span>
          </div>
        ))}
      </Card>
    </div>
  );
}

export default UsageWorkspaces;
