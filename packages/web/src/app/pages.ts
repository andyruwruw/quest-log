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
    component: OverviewPage,
  })
  .register({
    id: 'projects',
    title: 'Projects',
    path: '/projects',
    component: ProjectsPage,
  })
  .register({
    id: 'sessions',
    title: 'Sessions',
    path: '/sessions',
    component: SessionsPage,
  })
  .register({
    id: 'todos',
    title: 'Todos',
    path: '/todos',
    component: TodosPage,
  })
  .register({
    id: 'monitor',
    title: 'Monitor',
    path: '/monitor',
    component: MonitorPage,
  })
  .register({
    id: 'usage',
    title: 'Usage',
    path: '/usage',
    component: UsagePage,
  })
  .register({
    id: 'settings',
    title: 'Settings',
    path: '/settings',
    required: true,
    component: SettingsPage,
  });

export default PAGES;
