// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import { Projects } from '../../helpers/projects';
import TextBlock from '../../kit/text-block';
import TextLine from '../../kit/text-line';
import TextTable from '../../kit/text-table';

// Types
import type { Item } from '@quest-log/sdk';
import type { Tone } from '../../helpers/format';
import type { TextColumn } from '../../kit/text-table';
import type { WorkItem } from '../../types/demo';
import type { ProjectTabProps } from './project-tabs';

/**
 * Open ask columns: age, question, agent.
 */
const ASK_COLUMNS: TextColumn<Item>[] = [
  {
    key: 'age',
    width: 4,
    align: 'right',
    text: (item: Item): string => Format.ago(item.createdAt),
    tone: (): Tone => 'subtle',
  },
  {
    key: 'title',
    width: 'fill',
    text: (item: Item): string => item.title,
    tone: (): Tone => 'warn',
  },
  {
    key: 'agent',
    align: 'right',
    text: (item: Item): string => item.source.agent ?? '',
    tone: (): Tone => 'muted',
  },
];

/**
 * Todo columns: age, status, title, owner, what it waits on.
 */
const TODO_COLUMNS: TextColumn<WorkItem>[] = [
  {
    key: 'age',
    width: 4,
    align: 'right',
    text: (row: WorkItem): string => Format.ago(row.lastActive),
    tone: (): Tone => 'subtle',
  },
  {
    key: 'status',
    width: 7,
    text: (row: WorkItem): string => row.status,
    tone: (row: WorkItem): Tone => Format.workTone(row.status),
  },
  {
    key: 'title',
    width: 'fill',
    text: (row: WorkItem): string => row.title,
    tone: (row: WorkItem): Tone => (row.status === 'done' ? 'muted' : 'plain'),
  },
  {
    key: 'waitingOn',
    align: 'right',
    text: (row: WorkItem): string => (row.waitingOn ? `waiting on ${row.waitingOn}` : ''),
    tone: (): Tone => 'warn',
  },
  {
    key: 'owner',
    align: 'right',
    text: (row: WorkItem): string => row.owner,
    tone: (): Tone => 'muted',
  },
];

/**
 * A project's open asks, then its todos, unfinished ones first.
 *
 * @param {ProjectTabProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tab.
 */
function ProjectTodos({ project }: ProjectTabProps): React.JSX.Element {
  const {
    asks,
    todos,
  } = project;
  return (
    <>
      {asks.length > 0 && (
        <TextBlock
          aside={<span className='text-foreground-subtle'>{String(asks.length)}</span>}
          label='asks'>
          <TextTable
            columns={ASK_COLUMNS}
            rowKey={(item: Item): string => item.id}
            rows={asks}
            testId='ask-row' />
        </TextBlock>
      )}
      <TextBlock
        aside={<span className='text-foreground-subtle'>{Projects.counts(todos.map((row: WorkItem): string => row.status)) || '0'}</span>}
        label='todos'>
        {todos.length > 0
          ? (
            <TextTable
              columns={TODO_COLUMNS}
              rowKey={(row: WorkItem): string => row.id}
              rows={todos}
              testId='todo-row' />
          )
          : <TextLine>no todos</TextLine>}
      </TextBlock>
    </>
  );
}

export default ProjectTodos;
