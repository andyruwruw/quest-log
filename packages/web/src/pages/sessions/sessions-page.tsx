// Packages
import React from 'react';

// Local Imports
import api from '../../api';
import { Format } from '../../helpers/format';
import { useFetch } from '../../hooks/use-fetch';
import LoadState from '../../components/layout/load-state';
import ToneBadge from '../../components/status/tone-badge';
import Progress from '../../components/ui/feedback/progress';
import Card from '../../components/ui/primitives/card';

// Types
import type {
  AgentRun,
  LiveSession,
} from '../../types/demo';

/**
 * Context use, in percent, at which the meter turns to a warning.
 */
const CONTEXT_WARNING = 80;

/**
 * Running agents: the current task, burn rate, model, and a meter of how
 * full each one's context is.
 *
 * @returns {React.JSX.Element} The rendered page.
 */
export default function SessionsPage(): React.JSX.Element {
  const { data: work } = useFetch(
    api.demo.getWork,
    [],
  );
  const { data: usage } = useFetch(
    api.demo.getUsage,
    [],
  );

  if (!work || !usage) {
    return <LoadState />;
  }

  return (
    <div className='grid min-h-full auto-rows-[minmax(22rem,1fr)] grid-cols-1 gap-md 2xl:grid-cols-2'>
      {work.agents.map((agent: AgentRun): React.JSX.Element => {
        const live = usage.live.find((s: LiveSession): boolean => s.session === agent.id);
        return (
          <Card
            key={agent.id}
            className='overflow-hidden'>
            <div
              data-row
              className='flex h-full gap-xl rounded-lg p-xl'
              data-testid='session-row'
              tabIndex={-1}>
              <div className='flex min-w-0 flex-1 flex-col justify-between gap-lg'>
                <div className='flex items-center gap-md text-xl'>
                  <ToneBadge
                    label={agent.status}
                    tone={Format.workTone(agent.status)} />
                  <span className='font-semibold'>
                    {agent.name}
                  </span>
                  <span className='truncate text-foreground-muted'>
                    {agent.quest}
                  </span>
                </div>
                <h1 className='m-0 line-clamp-3 text-6xl leading-[1.1]'>
                  {agent.task}
                </h1>
                {live && (
                  <dl className='m-0 flex gap-xxl'>
                    <div>
                      <dt className='text-sm text-foreground-muted'>
                        Burn rate
                      </dt>
                      <dd className='m-0 text-3xl font-bold tracking-tight'>
                        {Format.usd(live.burnPerHour)}
                        <span className='text-lg font-normal text-foreground-muted'>
                          {' / hour'}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className='text-sm text-foreground-muted'>
                        Model
                      </dt>
                      <dd className='m-0 text-3xl font-bold tracking-tight'>
                        {live.model}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>
              {live && (
                <Progress
                  showValue
                  className='!text-base [&_[role=progressbar]]:w-10'
                  label='Context'
                  orientation='vertical'
                  tone={live.contextPct >= CONTEXT_WARNING ? 'warning' : 'success'}
                  value={live.contextPct} />
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
