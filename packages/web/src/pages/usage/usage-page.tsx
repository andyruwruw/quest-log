// Packages
import React from 'react';
import {
  Navigate,
  Route,
  Routes,
  useMatch,
} from 'react-router-dom';

// Local Imports
import api from '../../api';
import { useFetch } from '../../hooks/use-fetch';
import LoadState from '../../components/layout/load-state';
import PageTabs from '../../components/layout/page-tabs';
import MonthlyLimit from './monthly-limit';
import UsageInfo from './usage-info';
import UsageOverview from './usage-overview';
import UsageSettings from './usage-settings';
import UsageWorkspaces from './usage-workspaces';

// Types
import type { PageTab } from '../../components/layout/page-tabs';

/**
 * Usage tabs, left to right.
 */
const TABS: PageTab[] = [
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
  const onOverview = useMatch('/usage/overview') !== null;
  const { data } = useFetch(
    api.demo.getUsage,
    [],
  );

  return (
    <div className='flex min-h-full flex-col gap-md'>
      <div className='flex flex-wrap items-center gap-x-xxl gap-y-sm'>
        <PageTabs tabs={TABS} />
        {data && onOverview && <MonthlyLimit data={data} />}
      </div>
      {!data
        ? <LoadState />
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
