// Packages
import React from 'react';

// Local Imports
import api from '../../api';
import { useSettings } from '../../app/settings-context';
import { Format } from '../../helpers/format';
import { useFetch } from '../../hooks/use-fetch';
import TextLine from '../../kit/text-line';
import TextTable from '../../kit/text-table';

// Types
import type { Item } from '@quest-log/sdk';
import type { Tone } from '../../helpers/format';
import type { TextColumn } from '../../kit/text-table';

/**
 * Feed columns: time, kind, title, quest.
 */
const COLUMNS: TextColumn<Item>[] = [
  {
    key: 'time',
    width: 5,
    text: (item: Item): string => Format.time(item.createdAt),
    tone: (): Tone => 'subtle',
  },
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
    key: 'quest',
    align: 'right',
    text: (item: Item): string => item.questId,
    tone: (): Tone => 'muted',
  },
];

/**
 * Orders newest first, optionally with asks above everything else.
 *
 * @param {boolean} pinAsks - Whether asks go first.
 * @returns {(a: Item, b: Item) => number} Comparator.
 */
const byNewest = (pinAsks: boolean): (a: Item, b: Item) => number => (a: Item, b: Item): number => {
  if (pinAsks && (a.kind === 'ask') !== (b.kind === 'ask')) {
    return a.kind === 'ask' ? -1 : 1;
  }
  return b.createdAt.localeCompare(a.createdAt);
};

/**
 * Opens an item's link in a new tab, when it has one.
 *
 * @param {Item} item - Item to open.
 */
const openItem = (item: Item): void => {
  if (item.url) {
    window.open(item.url, '_blank', 'noopener');
  }
};

/**
 * What needs you: the agent stream across projects, asks pinned to the top.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function OverviewPage(): React.JSX.Element {
  const { get } = useSettings();
  const {
    data,
    loading,
  } = useFetch(
    api.demo.listItems,
    [],
  );

  if (loading || !data) {
    return <TextLine>loading...</TextLine>;
  }

  return (
    <TextTable
      columns={COLUMNS}
      rowKey={(item: Item): string => item.id}
      rows={[...data].sort(byNewest(get('overview.pinAsks') !== false))}
      testId='overview-item'
      onActivate={openItem} />
  );
}
