// Packages
import React from 'react';

// Local Imports
import { useSettings } from '../../app/settings-context';
import { Format } from '../../helpers/format';
import {
  BarStyles,
  Glyphs,
} from '../../helpers/glyphs';
import TextBlock from '../../kit/text-block';
import TextTable from '../../kit/text-table';

// Types
import type { Tone } from '../../helpers/format';
import type {
  BarStyle,
  Segment,
} from '../../helpers/glyphs';
import type { TextColumn } from '../../kit/text-table';
import type {
  DemoUsage,
  QuestSpend,
} from '../../types/demo';

/**
 * Width of the spend bars, in cells.
 */
const BAR_WIDTH = 40;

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
 * Workspace columns: name, a bar scaled to the largest, spend, and share.
 *
 * @param {number} max - Largest spend.
 * @param {number} total - Total spend.
 * @param {BarStyle} style - Bar style.
 * @returns {TextColumn<QuestSpend>[]} Columns.
 */
const columns = (max: number, total: number, style: BarStyle): TextColumn<QuestSpend>[] => [
  {
    key: 'quest',
    label: 'workspace',
    text: (row: QuestSpend): string => row.quest,
  },
  {
    key: 'bar',
    width: BAR_WIDTH,
    text: (): string => '',
    segments: (row: QuestSpend): Segment[] => Glyphs.bar(row.spend, max, BAR_WIDTH, style, 'accent'),
    solid: style === 'block',
  },
  {
    key: 'spend',
    label: 'spend',
    align: 'right',
    text: (row: QuestSpend): string => Format.usd(row.spend),
  },
  {
    key: 'share',
    label: 'share',
    align: 'right',
    text: (row: QuestSpend): string => `${Math.round(total > 0 ? (row.spend / total) * 100 : 0)}%`,
    tone: (): Tone => 'muted',
  },
];

/**
 * Spend by workspace.
 *
 * @param {UsageWorkspacesProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tab.
 */
function UsageWorkspaces({ data }: UsageWorkspacesProps): React.JSX.Element {
  const { get } = useSettings();
  const spends = data.byQuest.map((row: QuestSpend): number => row.spend);
  const total = spends.reduce((sum: number, v: number): number => sum + v, 0);

  return (
    <TextBlock
      aside={<span className='text-foreground'>{Format.usd(total)}</span>}
      label='by workspace'>
      <TextTable
        header
        columns={columns(Math.max(...spends, 0), total, BarStyles.parse(get('appearance.barStyle')))}
        rowKey={(row: QuestSpend): string => row.quest}
        rows={data.byQuest} />
    </TextBlock>
  );
}

export default UsageWorkspaces;
