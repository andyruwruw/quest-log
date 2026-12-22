// Packages
import React from 'react';

// Local Imports
import api from '../../api';
import { useSettings } from '../../app/settings-context';
import { Format } from '../../helpers/format';
import {
  BarStyles,
  Glyphs,
} from '../../helpers/glyphs';
import { useFetch } from '../../hooks/use-fetch';
import TextBlock from '../../kit/text-block';
import TextLine from '../../kit/text-line';
import TextTable from '../../kit/text-table';

// Types
import type { Tone } from '../../helpers/format';
import type {
  BarStyle,
  Segment,
} from '../../helpers/glyphs';
import type { TextColumn } from '../../kit/text-table';
import type {
  AgentRun,
  LiveSession,
} from '../../types/demo';

/**
 * Width of the context bar, in cells.
 */
const CTX_WIDTH = 20;

/**
 * Agent columns: status, name and project, task.
 */
const AGENT_COLUMNS: TextColumn<AgentRun>[] = [
  {
    key: 'status',
    width: 8,
    text: (a: AgentRun): string => a.status,
    tone: (a: AgentRun): Tone => Format.workTone(a.status),
  },
  {
    key: 'name',
    text: (a: AgentRun): string => `${a.name}@${a.quest}`,
  },
  {
    key: 'task',
    width: 'fill',
    text: (a: AgentRun): string => a.task,
    tone: (): Tone => 'muted',
  },
];

/**
 * Live session columns: project and model, context bar, percent, burn.
 *
 * @param {BarStyle} style - Bar style.
 * @returns {TextColumn<LiveSession>[]} Columns.
 */
const liveColumns = (style: BarStyle): TextColumn<LiveSession>[] => [
  {
    key: 'quest',
    text: (s: LiveSession): string => `${s.quest} (${s.model})`,
  },
  {
    key: 'ctx',
    width: CTX_WIDTH,
    text: (): string => '',
    segments: (s: LiveSession): Segment[] => Glyphs.bar(s.contextPct, 100, CTX_WIDTH, style, s.contextPct >= 80 ? 'warn' : 'accent'),
    solid: style === 'block',
  },
  {
    key: 'pct',
    align: 'right',
    text: (s: LiveSession): string => `${s.contextPct}% ctx`,
    tone: (): Tone => 'muted',
  },
  {
    key: 'burn',
    align: 'right',
    text: (s: LiveSession): string => `${Format.usd(s.burnPerHour)}/h`,
    tone: (): Tone => 'muted',
  },
];

/**
 * Running agents and each live session's context use and burn rate.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function SessionsPage(): React.JSX.Element {
  const { get } = useSettings();
  const { data: work } = useFetch(
    api.demo.getWork,
    [],
  );
  const { data: usage } = useFetch(
    api.demo.getUsage,
    [],
  );

  if (!work || !usage) {
    return <TextLine>loading...</TextLine>;
  }

  return (
    <div className='grid grid-cols-2 gap-cells-4'>
      <TextBlock label='agents'>
        <TextTable
          columns={AGENT_COLUMNS}
          rowKey={(a: AgentRun): string => a.id}
          rows={work.agents}
          testId='session-row' />
      </TextBlock>
      <TextBlock label='context'>
        <TextTable
          columns={liveColumns(BarStyles.parse(get('appearance.barStyle')))}
          rowKey={(s: LiveSession): string => s.session}
          rows={usage.live} />
      </TextBlock>
    </div>
  );
}
