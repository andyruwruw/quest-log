// Packages
import {
  Activity,
  Bot,
  FolderKanban,
  Gauge,
  LayoutList,
  ListTodo,
  Settings2,
} from 'lucide-react';

// Local Imports
import { PageRegistry } from './page-registry';
import MonitorPage from '../pages/monitor/monitor-page';
import OverviewPage from '../pages/overview/overview-page';
import ProjectsPage from '../pages/projects/projects-page';
import SessionsPage from '../pages/sessions/sessions-page';
import SettingsPage from '../pages/settings/settings-page';
import TodosPage from '../pages/todos/todos-page';
import UsagePage from '../pages/usage/usage-page';

/**
 * Built-in pages in nav order.
 */
const PAGES = new PageRegistry()
  .register({
    id: 'overview',
    title: 'Overview',
    path: '/overview',
    icon: LayoutList,
    component: OverviewPage,
  })
  .register({
    id: 'projects',
    title: 'Projects',
    path: '/projects',
    icon: FolderKanban,
    component: ProjectsPage,
  })
  .register({
    id: 'sessions',
    title: 'Sessions',
    path: '/sessions',
    icon: Bot,
    component: SessionsPage,
  })
  .register({
    id: 'todos',
    title: 'Todos',
    path: '/todos',
    icon: ListTodo,
    component: TodosPage,
  })
  .register({
    id: 'monitor',
    title: 'Monitor',
    path: '/monitor',
    icon: Activity,
    component: MonitorPage,
  })
  .register({
    id: 'usage',
    title: 'Usage',
    path: '/usage',
    icon: Gauge,
    component: UsagePage,
  })
  .register({
    id: 'settings',
    title: 'Settings',
    path: '/settings',
    icon: Settings2,
    required: true,
    component: SettingsPage,
  });

export default PAGES;
