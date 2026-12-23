// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import { Items } from '../../helpers/items';
import { Projects } from '../../helpers/projects';
import TextBlock from '../../kit/text-block';
import TextLine from '../../kit/text-line';
import TextTable from '../../kit/text-table';

// Types
import type { Tone } from '../../helpers/format';
import type { Paint } from '../../helpers/paint';
import type { LinkRow } from '../../helpers/projects';
import type { TextColumn } from '../../kit/text-table';
import type { ProjectTabProps } from './project-tabs';

/**
 * Link columns: state, host, title, agent, age.
 */
const COLUMNS: TextColumn<LinkRow>[] = [
  {
    key: 'state',
    width: 6,
    text: (row: LinkRow): string => row.state || '·',
    color: (row: LinkRow): Paint => (row.state ? Projects.stateColor(row.state) : 'subtle'),
  },
  {
    key: 'host',
    text: (row: LinkRow): string => Projects.host(row.item),
    tone: (): Tone => 'muted',
  },
  {
    key: 'title',
    width: 'fill',
    text: (row: LinkRow): string => row.item.title,
  },
  {
    key: 'agent',
    text: (row: LinkRow): string => row.item.source.agent ?? '',
    tone: (): Tone => 'muted',
  },
  {
    key: 'age',
    width: 4,
    align: 'right',
    text: (row: LinkRow): string => Format.ago(row.item.createdAt),
    tone: (): Tone => 'subtle',
  },
];

/**
 * A project's other links: issues, tickets, docs and dashboards. Opening
 * one goes to it.
 *
 * @param {ProjectTabProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tab.
 */
function ProjectLinks({ project }: ProjectTabProps): React.JSX.Element {
  const { links } = project;
  return (
    <TextBlock
      aside={<span className='text-foreground-subtle'>{String(links.length)}</span>}
      label='links'>
      {links.length > 0
        ? (
          <TextTable
            columns={COLUMNS}
            rowKey={(row: LinkRow): string => row.item.id}
            rows={links}
            testId='link-row'
            onActivate={(row: LinkRow): void => Items.open(row.item)} />
        )
        : <TextLine>no links</TextLine>}
    </TextBlock>
  );
}

export default ProjectLinks;
