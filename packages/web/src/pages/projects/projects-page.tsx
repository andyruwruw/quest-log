// Packages
import React from 'react';

// Local Imports
import api from '../../api';
import { Format } from '../../helpers/format';
import { useBoard } from '../../hooks/use-board';
import KindBadge from '../../components/items/kind-badge';
import KIND_ICONS from '../../components/items/kind-icons';
import EmptyNote from '../../components/layout/empty-note';
import LoadState from '../../components/layout/load-state';
import Card from '../../components/ui/primitives/card';

// Types
import type {
  Item,
  ItemKind,
} from '@quest-log/sdk';

/**
 * Items grouped under one quest.
 */
interface QuestGroup {
  /**
   * Quest id.
   */
  id: string;

  /**
   * Items, newest first.
   */
  items: Item[];

  /**
   * Newest item timestamp.
   */
  lastActivity: string;
}

/**
 * How many of a project's newest items its card lists.
 */
const LISTED = 4;

/**
 * Item kinds in the order they are counted.
 */
const KINDS: ItemKind[] = ['ask', 'done', 'note', 'link', 'panel', 'artifact'];

/**
 * Groups items by quest, most recently active first.
 *
 * @param {Item[]} items - Items to group.
 * @returns {QuestGroup[]} Quest groups.
 */
const groupByQuest = (items: Item[]): QuestGroup[] => {
  const groups = new Map<string, QuestGroup>();
  for (const item of [...items].sort((a: Item, b: Item): number => b.createdAt.localeCompare(a.createdAt))) {
    const group = groups.get(item.questId) ?? { id: item.questId, items: [], lastActivity: item.createdAt };
    group.items.push(item);
    groups.set(item.questId, group);
  }
  return [...groups.values()];
};

/**
 * Projects, each with its item counts by kind and its newest items.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function ProjectsPage(): React.JSX.Element {
  const {
    data,
    error,
  } = useBoard(
    api.board.listItems,
    'items',
  );

  if (!data) {
    return <LoadState error={error} />;
  }
  if (data.length === 0) {
    return <EmptyNote>No projects yet</EmptyNote>;
  }

  return (
    <div className='grid min-h-full auto-rows-fr grid-cols-1 gap-md lg:grid-cols-2 2xl:grid-cols-4'>
      {groupByQuest(data).map((group: QuestGroup): React.JSX.Element => (
        <Card
          key={group.id}
          className='p-xl focus-within:border-[color:var(--arw-fader-edge)]'>
          <div
            data-row
            className='flex h-full flex-col gap-lg rounded-md'
            data-testid='project-row'
            tabIndex={-1}>
            <div className='flex items-baseline justify-between gap-md'>
              <h2 className='m-0 truncate text-3xl'>
                {group.id}
              </h2>
              <time
                className='text-base tabular-nums text-foreground-subtle'
                dateTime={group.lastActivity}>
                {Format.time(group.lastActivity)}
              </time>
            </div>
            <div className='flex justify-between border-y border-divider py-sm'>
              {KINDS.map((kind: ItemKind): React.JSX.Element => {
                const Icon = KIND_ICONS[kind];
                const count = group.items.filter((item: Item): boolean => item.kind === kind).length;
                return (
                  <span
                    key={kind}
                    aria-label={`${count} ${kind}`}
                    className={`flex items-center gap-xxsm text-base tabular-nums ${count > 0 ? Format.tone(Format.kindTone(kind)) : 'text-foreground-subtle opacity-50'}`}
                    role='img'
                    title={kind}>
                    <Icon size={20} />
                    {count}
                  </span>
                );
              })}
            </div>
            <div className='flex flex-col gap-lg'>
              {group.items.slice(0, LISTED).map((item: Item): React.JSX.Element => (
                <div
                  key={item.id}
                  className='flex flex-col items-start gap-xsm'>
                  <span
                    className='max-w-full truncate text-xl font-medium leading-tight'
                    title={item.title}>
                    {item.title}
                  </span>
                  <span className='flex items-center gap-sm text-base tabular-nums text-foreground-subtle'>
                    <KindBadge kind={item.kind} />
                    {Format.time(item.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
