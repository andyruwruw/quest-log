// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import { Items } from '../../helpers/items';
import TextBlock from '../../kit/text-block';
import TextLine from '../../kit/text-line';
import TextTable from '../../kit/text-table';

// Types
import type { Item } from '@quest-log/sdk';
import type { Tone } from '../../helpers/format';
import type { TextColumn } from '../../kit/text-table';
import type { ProjectTabProps } from './project-tabs';

/**
 * Activity columns: age, kind, title, agent.
 */
const COLUMNS: TextColumn<Item>[] = [
  {
    key: 'age',
    width: 4,
    align: 'right',
    text: (item: Item): string => Format.ago(item.createdAt),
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
    key: 'agent',
    align: 'right',
    text: (item: Item): string => item.source.agent ?? '',
    tone: (): Tone => 'muted',
  },
];

/**
 * Everything a project's agents pushed, newest first.
 *
 * @param {ProjectTabProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tab.
 */
function ProjectActivity({ project }: ProjectTabProps): React.JSX.Element {
  const { items } = project;
  return (
    <TextBlock
      aside={<span className='text-foreground-subtle'>{Format.count(items.length, 'item')}</span>}
      label='activity'>
      {items.length > 0
        ? (
          <TextTable
            columns={COLUMNS}
            rowKey={(item: Item): string => item.id}
            rows={items}
            testId='activity-row'
            onActivate={Items.open} />
        )
        : <TextLine>no activity yet</TextLine>}
    </TextBlock>
  );
}

export default ProjectActivity;
