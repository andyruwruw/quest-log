// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import { Projects } from '../../helpers/projects';
import TextBlock from '../../kit/text-block';
import TextLine from '../../kit/text-line';
import TextTable from '../../kit/text-table';

// Types
import type { Tone } from '../../helpers/format';
import type { Paint } from '../../helpers/paint';
import type { TextColumn } from '../../kit/text-table';
import type { SessionRecord } from '../../types/demo';
import type { ProjectTabProps } from './project-tabs';

/**
 * Context use at or above this percent shows as a warning.
 */
const CONTEXT_WARN = 80;

/**
 * Color for a session's context use: dim once it has ended.
 *
 * @param {SessionRecord} s - Session.
 * @returns {Paint} Color.
 */
const contextColor = (s: SessionRecord): Paint => {
  if (s.contextPct === undefined) {
    return 'subtle';
  }
  return s.contextPct >= CONTEXT_WARN ? 'warn' : 'muted';
};

/**
 * Session columns: status, id, agent, model, task, context, tokens, cost,
 * start and last activity.
 */
const COLUMNS: TextColumn<SessionRecord>[] = [
  {
    key: 'status',
    label: 'status',
    width: 7,
    text: (s: SessionRecord): string => s.status,
    color: (s: SessionRecord): Paint => Projects.sessionColor(s.status),
  },
  {
    key: 'id',
    label: 'id',
    text: (s: SessionRecord): string => s.id,
    tone: (): Tone => 'muted',
  },
  {
    key: 'agent',
    label: 'agent',
    text: (s: SessionRecord): string => s.agent,
  },
  {
    key: 'model',
    label: 'model',
    text: (s: SessionRecord): string => s.model,
    tone: (): Tone => 'muted',
  },
  {
    key: 'task',
    label: 'task',
    width: 'fill',
    text: (s: SessionRecord): string => s.task,
  },
  {
    key: 'ctx',
    label: 'ctx',
    align: 'right',
    text: (s: SessionRecord): string => (s.contextPct === undefined ? '·' : `${s.contextPct}%`),
    color: contextColor,
  },
  {
    key: 'tokens',
    label: 'tokens',
    align: 'right',
    text: (s: SessionRecord): string => Format.tokens(s.tokens),
    tone: (): Tone => 'muted',
  },
  {
    key: 'cost',
    label: 'cost',
    align: 'right',
    text: (s: SessionRecord): string => Format.usd(s.cost),
  },
  {
    key: 'started',
    label: 'started',
    align: 'right',
    text: (s: SessionRecord): string => Format.ago(s.startedAt),
    tone: (): Tone => 'subtle',
  },
  {
    key: 'last',
    label: 'last',
    align: 'right',
    text: (s: SessionRecord): string => Format.ago(s.lastActive),
    tone: (): Tone => 'subtle',
  },
];

/**
 * A project's agent sessions, open ones first.
 *
 * @param {ProjectTabProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tab.
 */
function ProjectSessions({ project }: ProjectTabProps): React.JSX.Element {
  const { sessions } = project;
  return (
    <TextBlock
      aside={<span className='text-foreground-subtle'>{Projects.counts(sessions.map((s: SessionRecord): string => s.status)) || '0'}</span>}
      label='sessions'>
      {sessions.length > 0
        ? (
          <TextTable
            header
            columns={COLUMNS}
            rowKey={(s: SessionRecord): string => s.id}
            rows={sessions}
            testId='session-row' />
        )
        : <TextLine>no sessions yet</TextLine>}
    </TextBlock>
  );
}

export default ProjectSessions;
