// Packages
import React from 'react';
import {
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';

// Local Imports
import api from '../../api';
import { useFetch } from '../../hooks/use-fetch';
import TextLine from '../../kit/text-line';
import TextTabs from '../../kit/text-tabs';
import UsageInfo from './usage-info';
import UsageOverview from './usage-overview';
import UsageSettings from './usage-settings';
import UsageWorkspaces from './usage-workspaces';

// Types
import type { TextTab } from '../../kit/text-tabs';

/**
 * Usage tabs, left to right.
 */
const TABS: TextTab[] = [
  {
    id: 'overview',
    title: 'Overview',
    path: '/usage/overview',
  },
  {
    id: 'workspaces',
    title: 'Workspaces',
    path: '/usage/workspaces',
  },
  {
    id: 'info',
    title: 'Info',
    path: '/usage/info',
  },
  {
    id: 'settings',
    title: 'Settings',
    path: '/usage/settings',
  },
];

/**
 * Usage: tabs for the overview, spend by workspace, detail charts, and
 * usage settings.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function UsagePage(): React.JSX.Element {
  const {
    data,
    loading,
  } = useFetch(
    api.demo.getUsage,
    [],
  );

  return (
    <div>
      <TextTabs tabs={TABS} />
      {loading || !data
        ? <TextLine>loading...</TextLine>
        : (
          <Routes>
            <Route
              element={<UsageOverview data={data} />}
              path='overview' />
            <Route
              element={<UsageWorkspaces data={data} />}
              path='workspaces' />
            <Route
              element={<UsageInfo data={data} />}
              path='info' />
            <Route
              element={<UsageSettings />}
              path='settings' />
            <Route
              element={(
                <Navigate
                  replace
                  to='/usage/overview' />
              )}
              path='*' />
          </Routes>
        )}
    </div>
  );
}
