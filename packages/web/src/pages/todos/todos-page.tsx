// Packages
import React from 'react';

// Local Imports
import api from '../../api';
import { Format } from '../../helpers/format';
import { useFetch } from '../../hooks/use-fetch';
import TextLine from '../../kit/text-line';
import TextTable from '../../kit/text-table';

// Types
import type { Tone } from '../../helpers/format';
import type { TextColumn } from '../../kit/text-table';
import type {
  WorkItem,
} from '../../types/demo';

/**
 * Board columns: status, title, project, owner, waiting on, last active.
 */
const BOARD_COLUMNS: TextColumn<WorkItem>[] = [
  {
    key: 'status',
    label: 'status',
    text: (row: WorkItem): string => row.status,
    tone: (row: WorkItem): Tone => Format.workTone(row.status),
  },
  {
    key: 'title',
    label: 'item',
    text: (row: WorkItem): string => row.title,
  },
  {
    key: 'project',
    label: 'project',
    text: (row: WorkItem): string => row.questId,
    tone: (): Tone => 'muted',
  },
  {
    key: 'owner',
    label: 'owner',
    text: (row: WorkItem): string => row.owner,
    tone: (): Tone => 'muted',
  },
  {
    key: 'waitingOn',
    label: 'waiting on',
    text: (row: WorkItem): string => row.waitingOn ?? '',
    tone: (): Tone => 'warn',
  },
  {
    key: 'lastActive',
    label: 'active',
    text: (row: WorkItem): string => Format.time(row.lastActive),
    tone: (): Tone => 'subtle',
  },
];

/**
 * The todo board from the demo work fixture.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function TodosPage(): React.JSX.Element {
  const {
    data,
    loading,
  } = useFetch(
    api.demo.getWork,
    [],
  );

  if (loading || !data) {
    return <TextLine>loading...</TextLine>;
  }

  return (
    <TextTable
      boxed
      header
      columns={BOARD_COLUMNS}
      rowKey={(row: WorkItem): string => row.id}
      rows={data.board}
      testId='todo-row' />
  );
}
