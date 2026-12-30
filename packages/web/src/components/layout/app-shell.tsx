// Packages
import React from 'react';
import {
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';

// Local Imports
import {
  SettingsProvider,
  useSettings,
} from '../../app/settings-context';
import { useKeyNav } from '../../hooks/use-key-nav';
import NavRail from './nav-rail';
import PageLayout from '../ui/layout/page-layout';
import StatusPanel from './status-panel';

// Types
import type {
  PageEntry,
  PageRegistry,
} from '../../app/page-registry';

/**
 * Props for the AppShell component.
 */
interface AppShellProps {
  /**
   * Pages to route and list in the nav.
   */
  registry: PageRegistry;
}

/**
 * Shell body: the sidebar of shown pages with the clock and health below it,
 * beside the routed page. Hidden pages are not routed; their paths fall back
 * to the first shown page.
 *
 * @returns {React.JSX.Element} The rendered body.
 */
function ShellBody(): React.JSX.Element {
  const {
    pages,
    get,
  } = useSettings();
  const shown = pages.filter((p: PageEntry): boolean => p.required === true || get(`tabs.${p.id}`) !== false);
  const first = shown[0];
  useKeyNav();

  return (
    <PageLayout className='flex h-screen !max-w-none !p-0'>
      <div className='flex w-nav shrink-0 flex-col justify-between gap-xl overflow-y-auto border-r border-divider bg-background-alt p-sm'>
        <NavRail pages={shown} />
        <StatusPanel />
      </div>
      <main className='min-w-0 flex-1 overflow-auto p-lg'>
        <Routes>
          {shown.map((page: PageEntry): React.JSX.Element => (
            <Route
              key={page.id}
              element={<page.component />}
              path={`${page.path}/*`} />
          ))}
          {first && (
            <Route
              element={(
                <Navigate
                  replace
                  to={first.path} />
              )}
              path='*' />
          )}
        </Routes>
      </main>
    </PageLayout>
  );
}

/**
 * Full-viewport shell with settings in scope.
 *
 * @param {AppShellProps} props - Component props.
 * @returns {React.JSX.Element} The rendered shell.
 */
function AppShell({ registry }: AppShellProps): React.JSX.Element {
  return (
    <SettingsProvider pages={registry.list()}>
      <ShellBody />
    </SettingsProvider>
  );
}

export default AppShell;
