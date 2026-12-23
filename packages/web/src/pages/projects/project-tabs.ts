// Types
import type { ProjectSummary } from '../../helpers/projects';
import type { TextTab } from '../../kit/text-tabs';

/**
 * A tab inside a project.
 */
export type ProjectTabId = 'sessions' | 'prs' | 'links' | 'todos' | 'activity';

/**
 * Props every project tab view takes.
 */
export interface ProjectTabProps {
  /**
   * Project to show.
   */
  project: ProjectSummary;
}

/**
 * The tabs inside a project and their routes.
 */
export class ProjectTabs {
  static readonly IDS: readonly ProjectTabId[] = [
    'sessions',
    'prs',
    'links',
    'todos',
    'activity',
  ];

  private static readonly _TITLES: Record<ProjectTabId, string> = {
    sessions: 'Sessions',
    prs: 'PRs',
    links: 'Links',
    todos: 'Todos',
    activity: 'Activity',
  };

  /**
   * A tab id from a route segment.
   *
   * @param {string | undefined} value - Route segment.
   * @returns {ProjectTabId | undefined} Tab id, or undefined when unknown.
   */
  static parse(value: string | undefined): ProjectTabId | undefined {
    return ProjectTabs.IDS.find((id: ProjectTabId): boolean => id === value);
  }

  /**
   * Route to a project's tab.
   *
   * @param {string} projectId - Project id.
   * @param {ProjectTabId} tab - Tab.
   * @returns {string} Path.
   */
  static path(projectId: string, tab: ProjectTabId): string {
    return `/projects/${projectId}/${tab}`;
  }

  /**
   * A project's tabs, left to right.
   *
   * @param {string} projectId - Project id.
   * @returns {TextTab[]} Tabs.
   */
  static list(projectId: string): TextTab[] {
    return ProjectTabs.IDS.map((id: ProjectTabId): TextTab => ({
      id,
      title: ProjectTabs._TITLES[id],
      path: ProjectTabs.path(projectId, id),
    }));
  }
}
