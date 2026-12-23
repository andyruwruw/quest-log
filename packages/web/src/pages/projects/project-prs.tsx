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
 * Pull request columns: number, state, checks, title, agent, age.
 */
const COLUMNS: TextColumn<LinkRow>[] = [
  {
    key: 'number',
    align: 'right',
    text: (row: LinkRow): string => Projects.pullNumber(row.item),
    tone: (): Tone => 'muted',
  },
  {
    key: 'state',
    width: 6,
    text: (row: LinkRow): string => row.state || '·',
    color: (row: LinkRow): Paint => (row.state ? Projects.stateColor(row.state) : 'subtle'),
  },
  {
    key: 'checks',
    width: 7,
    text: (row: LinkRow): string => (row.checks ? Projects.checkLabel(row.checks) : '·'),
    color: (row: LinkRow): Paint => (row.checks ? Projects.checkColor(row.checks) : 'subtle'),
  },
  {
    key: 'title',
    width: 'fill',
    text: (row: LinkRow): string => Projects.pullTitle(row.item),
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
 * A project's pull requests with live state and checks. Opening one goes
 * to it.
 *
 * @param {ProjectTabProps} props - Component props.
 * @returns {React.JSX.Element} The rendered tab.
 */
function ProjectPrs({ project }: ProjectTabProps): React.JSX.Element {
  const { prs } = project;
  return (
    <TextBlock
      aside={<span className='text-foreground-subtle'>{Projects.counts(prs.map((row: LinkRow): string => row.state)) || '0'}</span>}
      label='pull requests'>
      {prs.length > 0
        ? (
          <TextTable
            columns={COLUMNS}
            rowKey={(row: LinkRow): string => row.item.id}
            rows={prs}
            testId='pr-row'
            onActivate={(row: LinkRow): void => Items.open(row.item)} />
        )
        : <TextLine>no pull requests</TextLine>}
    </TextBlock>
  );
}

export default ProjectPrs;
