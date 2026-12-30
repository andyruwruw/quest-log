// Packages
import React, {
  useEffect,
  useState,
} from 'react';

// Local Imports
import api from '../../api';
import { useSettings } from '../../app/settings-context';
import { CLOCK_TICK_MS } from '../../config';
import { Format } from '../../helpers/format';
import { useBoard } from '../../hooks/use-board';
import Lamp from '../status/lamp';

// Types
import type { Tone } from '../../helpers/format';
import type { Health } from '../../types/demo';

/**
 * Tone and text for a server problem.
 */
interface HealthText {
  /**
   * Color.
   */
  tone: Tone;

  /**
   * Text.
   */
  label: string;
}

/**
 * Picks the tone and text for what is wrong with the server, if anything.
 *
 * @param {Health} health - Health summary.
 * @returns {HealthText | null} Tone and text, or null when all is well.
 */
const problemText = (health: Health): HealthText | null => {
  if (!health.serverUp) {
    return { tone: 'error', label: 'Server down' };
  }
  if (health.pluginErrors > 0) {
    return { tone: 'error', label: `${health.pluginErrors} plugin errors` };
  }
  if (health.staleProviders > 0) {
    return { tone: 'warn', label: `${health.staleProviders} stale` };
  }
  return null;
};

/**
 * Local time, date, and UTC time at the foot of the sidebar, with a line
 * above them only while something is wrong with the server.
 *
 * @returns {React.JSX.Element} The rendered panel.
 */
function StatusPanel(): React.JSX.Element {
  const [
    now,
    setNow,
  ] = useState<Date>(new Date());
  const { get } = useSettings();
  const { data: health } = useBoard(
    api.board.getHealth,
    'connection',
  );

  useEffect(
    (): () => void => {
      const timer = setInterval(
        (): void => setNow(new Date()),
        CLOCK_TICK_MS,
      );
      return (): void => clearInterval(timer);
    },
    [],
  );

  const problem = health && problemText(health);
  const hour12 = get('appearance.clock') === '12h';

  return (
    <footer className='-mx-xxsm -mb-xxsm flex flex-col gap-xsm'>
      {problem && (
        <span
          className={`flex items-center gap-xsm text-sm ${Format.tone(problem.tone)}`}
          data-testid='health-badge'>
          <Lamp tone={problem.tone} />
          {problem.label}
        </span>
      )}
      <time
        className='flex flex-col gap-xsm tabular-nums'
        data-testid='clock'
        dateTime={now.toISOString()}>
        <span className='font-display text-4xl font-bold tracking-tight'>
          {now.toLocaleTimeString(
            [],
            { hour: hour12 ? 'numeric' : '2-digit', minute: '2-digit', hour12 },
          )}
        </span>
        <span className='flex justify-between text-sm text-foreground-muted'>
          <span>{Format.shortDate(now)}</span>
          <span>{Format.utcTime(now)}</span>
        </span>
      </time>
    </footer>
  );
}

export default StatusPanel;
