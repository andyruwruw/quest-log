// Packages
import React from 'react';

// Local Imports
import api from '../../api';
import { Format } from '../../helpers/format';
import { useFetch } from '../../hooks/use-fetch';
import TextLine from '../../kit/text-line';
import TextTable from '../../kit/text-table';

// Types
import type { StatusRow } from '@quest-log/sdk';
import type { Tone } from '../../helpers/format';
import type { TextColumn } from '../../kit/text-table';

/**
 * Status columns: state, label, detail.
 */
const COLUMNS: TextColumn<StatusRow>[] = [
  {
    key: 'state',
    width: 8,
    text: (row: StatusRow): string => row.state,
    tone: (row: StatusRow): Tone => Format.stateTone(row.state),
  },
  {
    key: 'label',
    text: (row: StatusRow): string => row.label,
  },
  {
    key: 'detail',
    width: 'fill',
    text: (row: StatusRow): string => row.detail ?? '',
    tone: (): Tone => 'muted',
  },
];

/**
 * Status rows from the demo status source.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function MonitorPage(): React.JSX.Element {
  const {
    data,
    loading,
  } = useFetch(
    api.demo.listStatus,
    [],
  );

  if (loading || !data) {
    return <TextLine>loading...</TextLine>;
  }

  return (
    <TextTable
      columns={COLUMNS}
      rowKey={(row: StatusRow): string => row.label}
      rows={data}
      testId='monitor-row' />
  );
}
