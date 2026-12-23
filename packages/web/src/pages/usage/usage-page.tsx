// Packages
import React from 'react';
import {
  Navigate,
  Route,
  Routes,
  useParams,
} from 'react-router-dom';

// Local Imports
import api from '../../api';
import { useFetch } from '../../hooks/use-fetch';
import MenuLayout from '../../kit/menu-layout';
import TextBlock from '../../kit/text-block';
import TextLine from '../../kit/text-line';
import TextMenu from '../../kit/text-menu';
import UsageInfo from './usage-info';
import UsageOverview from './usage-overview';
import UsageSettings from './usage-settings';
import UsageWorkspaces from './usage-workspaces';

// Types
import type { TextMenuItem } from '../../kit/text-menu';

/**
 * Usage sections, top to bottom.
 */
const SECTIONS: TextMenuItem[] = [
  {
    id: 'overview',
    title: 'overview',
    path: '/usage/overview',
  },
  {
    id: 'workspaces',
    title: 'workspaces',
    path: '/usage/workspaces',
  },
  {
    id: 'info',
    title: 'info',
    path: '/usage/info',
  },
  {
    id: 'settings',
    title: 'settings',
    path: '/usage/settings',
  },
];

/**
 * Usage: a menu on the left for the overview, spend by workspace, detail
 * charts, and usage settings, with the open section beside it.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function UsagePage(): React.JSX.Element {
  const { '*': rest = '' } = useParams();
  const {
    data,
    loading,
  } = useFetch(
    api.demo.getUsage,
    [],
  );

  return (
    <MenuLayout
      menu={(
        <TextBlock label='usage'>
          <TextMenu
            currentId={rest.split('/')[0]}
            items={SECTIONS}
            testId='usage-menu' />
        </TextBlock>
      )}>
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
    </MenuLayout>
  );
}
