// Packages
import React from 'react';
import {
  Navigate,
  useParams,
} from 'react-router-dom';

// Local Imports
import api from '../../api';
import { Projects } from '../../helpers/projects';
import { useFetch } from '../../hooks/use-fetch';
import MenuLayout from '../../kit/menu-layout';
import TextLine from '../../kit/text-line';
import ProjectDetail from './project-detail';
import ProjectList from './project-list';
import { ProjectTabs } from './project-tabs';

// Types
import type { ProjectSummary } from '../../helpers/projects';
import type { WorkspaceUsage } from '../../types/demo';

/**
 * Projects: a menu of projects on the left, the open project and its tabs
 * on the right. The open project and tab are in the URL as
 * `/projects/<id>/<tab>`; anything else goes to the most recently active
 * project's first tab.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function ProjectsPage(): React.JSX.Element {
  const { '*': rest = '' } = useParams();
  const [
    id,
    segment,
  ] = rest.split('/');
  const items = useFetch(
    api.demo.listItems,
    [],
  );
  const quests = useFetch(
    api.demo.getQuests,
    [],
  );
  const sessions = useFetch(
    api.demo.listSessions,
    [],
  );
  const work = useFetch(
    api.demo.getWork,
    [],
  );
  const usage = useFetch(
    api.demo.getUsage,
    [],
  );

  if (!items.data || !quests.data || !sessions.data || !work.data) {
    return <TextLine>loading...</TextLine>;
  }

  const all = Projects.summarize({
    quests: quests.data.quests,
    items: items.data,
    links: quests.data.links,
    sessions: sessions.data,
    todos: work.data.board,
  });
  const active = all.filter((p: ProjectSummary): boolean => !p.quest.archivedAt);
  const archived = all.filter((p: ProjectSummary): boolean => Boolean(p.quest.archivedAt));
  const selected = all.find((p: ProjectSummary): boolean => p.quest.id === id) ?? active[0];
  const tab = ProjectTabs.parse(segment);

  if (!selected) {
    return <TextLine>no projects yet</TextLine>;
  }
  if (selected.quest.id !== id || !tab) {
    return (
      <Navigate
        replace
        to={ProjectTabs.path(selected.quest.id, tab ?? 'sessions')} />
    );
  }

  const days = usage.data?.workspaces?.find((ws: WorkspaceUsage): boolean => ws.name === selected.quest.name)?.days;

  return (
    <MenuLayout
      menu={(
        <ProjectList
          active={active}
          archived={archived}
          selectedId={selected.quest.id}
          tab={tab} />
      )}>
      <ProjectDetail
        days={days}
        project={selected}
        tab={tab} />
    </MenuLayout>
  );
}
