// Packages
import React from 'react';

// Local Imports
import TextBlock from '../../kit/text-block';
import TextMenu from '../../kit/text-menu';
import { ProjectTabs } from './project-tabs';

// Types
import type { ProjectSummary } from '../../helpers/projects';
import type { TextMenuItem } from '../../kit/text-menu';
import type { ProjectTabId } from './project-tabs';

/**
 * Props for the ProjectList component.
 */
interface ProjectListProps {
  /**
   * Active projects, most recent first.
   */
  active: ProjectSummary[];

  /**
   * Archived projects, most recent first.
   */
  archived: ProjectSummary[];

  /**
   * Id of the open project.
   */
  selectedId?: string;

  /**
   * Open tab, kept when switching projects.
   */
  tab: ProjectTabId;
}

/**
 * Menu entries for projects, each opening on the current tab.
 *
 * @param {ProjectSummary[]} projects - Projects.
 * @param {ProjectTabId} tab - Tab to open on.
 * @returns {TextMenuItem[]} Entries.
 */
const entries = (projects: ProjectSummary[], tab: ProjectTabId): TextMenuItem[] => projects.map((p: ProjectSummary): TextMenuItem => ({
  id: p.quest.id,
  title: p.quest.name,
  path: ProjectTabs.path(p.quest.id, tab),
}));

/**
 * A menu of active projects, then archived ones. The open project is
 * brighter.
 *
 * @param {ProjectListProps} props - Component props.
 * @returns {React.JSX.Element} The rendered menu.
 */
function ProjectList({
  active,
  archived,
  selectedId,
  tab,
}: ProjectListProps): React.JSX.Element {
  return (
    <div className='min-w-0'>
      <TextBlock
        aside={<span className='text-foreground-subtle'>{String(active.length)}</span>}
        label='projects'>
        <TextMenu
          currentId={selectedId}
          items={entries(active, tab)}
          testId='project-row' />
      </TextBlock>
      {archived.length > 0 && (
        <TextBlock
          aside={<span className='text-foreground-subtle'>{String(archived.length)}</span>}
          label='archived'>
          <TextMenu
            currentId={selectedId}
            items={entries(archived, tab)}
            testId='archived-row' />
        </TextBlock>
      )}
    </div>
  );
}

export default ProjectList;
