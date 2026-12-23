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
import NavTabs from './nav-tabs';
import Rule from '../../kit/rule';
import VRule from '../../kit/v-rule';
import StatusLine from './status-line';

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
 * Shell body: a box-drawn frame around the routed page, its top edge
 * carrying the tabs of shown pages and its bottom edge the status line.
 * Hidden pages are not routed; their paths fall back to the first shown
 * page.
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
    <div className='flex h-screen w-screen flex-col overflow-hidden bg-background p-window'>
      <header className='flex h-cell shrink-0 gap-cells-2 whitespace-pre'>
        <span className='shrink-0 select-none text-border'>┌─</span>
        <NavTabs pages={shown} />
        <span className='flex min-w-0 flex-1 select-none text-border'>
          <Rule />
          <span className='w-cell shrink-0'>┐</span>
        </span>
      </header>
      <div className='flex min-h-0 flex-1'>
        <VRule />
        <main className='min-h-0 min-w-0 flex-1 overflow-auto px-cell'>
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
        <VRule />
      </div>
      <StatusLine />
    </div>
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
