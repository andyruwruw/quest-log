// Packages
import React from 'react';

// Local Imports
import api from '../../api';
import { Format } from '../../helpers/format';
import { useFetch } from '../../hooks/use-fetch';
import LoadState from '../../components/layout/load-state';
import Lamp from '../../components/status/lamp';
import ToneBadge from '../../components/status/tone-badge';
import Card from '../../components/ui/primitives/card';

// Types
import type { StatusRow } from '@quest-log/sdk';

/**
 * One panel per status source, errors outlined.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function MonitorPage(): React.JSX.Element {
  const { data } = useFetch(
    api.demo.listStatus,
    [],
  );

  if (!data) {
    return <LoadState />;
  }

  return (
    <div className='grid min-h-full auto-rows-[minmax(12rem,1fr)] grid-cols-1 gap-md lg:grid-cols-2 2xl:grid-cols-3'>
      {data.map((row: StatusRow): React.JSX.Element => {
        const tone = Format.stateTone(row.state);
        return (
          <Card
            key={row.label}
            className={`overflow-hidden ${row.state === 'error' ? '!border-status-error-dot' : ''}`.trim()}>
            <div
              data-row
              className='flex h-full flex-col justify-between rounded-lg p-xl'
              data-testid='monitor-row'
              tabIndex={-1}>
              <div className='flex items-center justify-between'>
                <Lamp tone={tone} />
                <ToneBadge
                  label={row.state}
                  tone={tone} />
              </div>
              <div className='flex flex-col gap-xsm'>
                <h2 className='m-0 text-4xl'>
                  {row.label}
                </h2>
                <span className='text-xl text-foreground-muted'>
                  {row.detail}
                </span>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
