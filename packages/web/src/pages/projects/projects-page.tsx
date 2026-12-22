// Packages
import React from 'react';

// Local Imports
import api from '../../api';
import { Format } from '../../helpers/format';
import { useFetch } from '../../hooks/use-fetch';
import TextLine from '../../kit/text-line';
import TextTable from '../../kit/text-table';

// Types
import type {
  Item,
  ItemKind,
} from '@quest-log/sdk';
import type { Tone } from '../../helpers/format';
import type { TextColumn } from '../../kit/text-table';

/**
 * Items grouped under one quest.
 */
interface QuestGroup {
  /**
   * Quest id.
   */
  id: string;

  /**
   * Item counts by kind.
   */
  counts: Partial<Record<ItemKind, number>>;

  /**
   * Newest item timestamp.
   */
  lastActivity: string;
}

/**
 * Item kinds in column order.
 */
const KINDS: ItemKind[] = ['ask', 'done', 'note', 'link', 'panel', 'artifact'];

/**
 * Quest columns: name, one count per kind, last activity.
 */
const COLUMNS: TextColumn<QuestGroup>[] = [
  {
    key: 'id',
    label: 'project',
    text: (group: QuestGroup): string => group.id,
  },
  ...KINDS.map((kind: ItemKind): TextColumn<QuestGroup> => ({
    key: kind,
    label: kind,
    align: 'right',
    text: (group: QuestGroup): string => String(group.counts[kind] ?? '·'),
    tone: (group: QuestGroup): Tone => (group.counts[kind] ? Format.kindTone(kind) : 'subtle'),
  })),
  {
    key: 'last',
    label: 'last',
    text: (group: QuestGroup): string => Format.time(group.lastActivity),
    tone: (): Tone => 'subtle',
  },
];

/**
 * Groups items by quest, most recently active first.
 *
 * @param {Item[]} items - Items to group.
 * @returns {QuestGroup[]} Quest groups.
 */
const groupByQuest = (items: Item[]): QuestGroup[] => {
  const groups = new Map<string, QuestGroup>();
  for (const item of items) {
    const group = groups.get(item.questId) ?? { id: item.questId, counts: {}, lastActivity: item.createdAt };
    group.counts[item.kind] = (group.counts[item.kind] ?? 0) + 1;
    if (item.createdAt > group.lastActivity) {
      group.lastActivity = item.createdAt;
    }
    groups.set(item.questId, group);
  }
  return [...groups.values()].sort((a: QuestGroup, b: QuestGroup): number => b.lastActivity.localeCompare(a.lastActivity));
};

/**
 * Projects with item counts by kind.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function ProjectsPage(): React.JSX.Element {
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
      boxed
      header
      columns={COLUMNS}
      rowKey={(group: QuestGroup): string => group.id}
      rows={groupByQuest(data)}
      testId='project-row' />
  );
}
