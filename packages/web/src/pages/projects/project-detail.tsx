// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import { PaintStyle } from '../../helpers/paint';
import { Projects } from '../../helpers/projects';
import TextBlock from '../../kit/text-block';
import TextTabs from '../../kit/text-tabs';
import ProjectActivity from './project-activity';
import ProjectAside from './project-aside';
import ProjectLinks from './project-links';
import ProjectPrs from './project-prs';
import ProjectSessions from './project-sessions';
import { ProjectTabs } from './project-tabs';
import ProjectTodos from './project-todos';

// Types
import type { Paint } from '../../helpers/paint';
import type { ProjectSummary } from '../../helpers/projects';
import type {
  DayUsage,
  QuestMember,
  WorkItem,
} from '../../types/demo';
import type {
  ProjectTabId,
  ProjectTabProps,
} from './project-tabs';

/**
 * The view for each tab.
 */
const VIEWS: Record<ProjectTabId, React.ComponentType<ProjectTabProps>> = {
  sessions: ProjectSessions,
  prs: ProjectPrs,
  links: ProjectLinks,
  todos: ProjectTodos,
  activity: ProjectActivity,
};

/**
 * Props for the ProjectDetail component.
 */
interface ProjectDetailProps {
  /**
   * Project to show.
   */
  project: ProjectSummary;

  /**
   * Open tab.
   */
  tab: ProjectTabId;

  /**
   * The project's daily spend, oldest first, when the usage source has it.
   */
  days?: DayUsage[];
}

/**
 * A run of `text` segments separated by dim `·`.
 *
 * @param {{ text: string; color: Paint }[]} parts - Parts.
 * @returns {React.JSX.Element} The rendered line.
 */
const dotted = (parts: { text: string; color: Paint }[]): React.JSX.Element => (
  <div className='h-cell overflow-hidden whitespace-pre'>
    {parts.map((part: { text: string; color: Paint }, i: number): React.JSX.Element => (
      <React.Fragment key={part.text}>
        {i > 0 && <span className='text-foreground-subtle'>{' · '}</span>}
        <span {...PaintStyle.props(part.color)}>{part.text}</span>
      </React.Fragment>
    ))}
  </div>
);

/**
 * One project: its members and a summary line, then tabs for sessions,
 * pull requests, links, todos and activity, with spend and the shelf in a
 * column beside them.
 *
 * @param {ProjectDetailProps} props - Component props.
 * @returns {React.JSX.Element} The rendered detail.
 */
function ProjectDetail({
  project,
  tab,
  days,
}: ProjectDetailProps): React.JSX.Element {
  const {
    quest,
    asks,
    prs,
    sessions,
    todos,
    shelf,
  } = project;
  const live = sessions.filter(Projects.isLive).length;
  const openPrs = prs.filter(Projects.isOpen).length;
  const openTodos = todos.filter((row: WorkItem): boolean => row.status !== 'done').length;
  const View = VIEWS[tab];

  return (
    <div
      className='min-w-0'
      data-testid='project-detail'>
      <TextBlock
        aside={(
          <span className='text-foreground-subtle'>
            {quest.members.map((m: QuestMember): string => `${m.kind} ${m.key}`).join(' · ')}
          </span>
        )}
        label={quest.name}>
        {dotted([
          { text: `${Format.count(live, 'session')} live`, color: live > 0 ? 'accent' : 'muted' },
          { text: `${Format.count(asks.length, 'ask')} open`, color: asks.length > 0 ? 'warn' : 'muted' },
          { text: `${Format.count(openPrs, 'pr')} open`, color: openPrs > 0 ? 'ok' : 'muted' },
          { text: `${Format.count(openTodos, 'todo')} open`, color: openTodos > 0 ? 'plain' : 'muted' },
          { text: `active ${Format.ago(quest.lastActivity)} ago`, color: 'muted' },
          quest.archivedAt
            ? { text: `archived ${Format.shortDate(new Date(quest.archivedAt))}`, color: 'subtle' }
            : { text: `since ${Format.shortDate(new Date(quest.createdAt))}`, color: 'subtle' },
        ])}
      </TextBlock>
      <TextTabs tabs={ProjectTabs.list(quest.id)} />
      <div className='grid grid-cols-3 gap-cells-4'>
        <div className='col-span-2 min-w-0'>
          <View project={project} />
        </div>
        <ProjectAside
          days={days}
          shelf={shelf} />
      </div>
    </div>
  );
}

export default ProjectDetail;
