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
import { useFetch } from '../../hooks/use-fetch';
import Rule from '../../kit/rule';

// Types
import type { Health } from '../../types/demo';
import type { Tone } from '../../helpers/format';

/**
 * Tone and text for a health summary.
 */
interface HealthText {
  /**
   * Text color.
   */
  tone: Tone;

  /**
   * Text.
   */
  label: string;
}

/**
 * Picks the tone and text for a health summary.
 *
 * @param {Health | null} health - Health summary, or null while loading.
 * @returns {HealthText} Tone and text.
 */
const healthText = (health: Health | null): HealthText => {
  if (!health) {
    return { tone: 'warn', label: 'connecting' };
  }
  if (!health.serverUp) {
    return { tone: 'error', label: 'server down' };
  }
  if (health.pluginErrors > 0) {
    return { tone: 'error', label: `${health.pluginErrors} plugin errors` };
  }
  if (health.staleProviders > 0) {
    return { tone: 'warn', label: `${health.staleProviders} stale` };
  }
  return { tone: 'ok', label: 'healthy' };
};

/**
 * The frame's bottom edge, carrying health, date, local time, and UTC time
 * at the right.
 *
 * @returns {React.JSX.Element} The rendered bar.
 */
function StatusLine(): React.JSX.Element {
  const [
    now,
    setNow,
  ] = useState<Date>(new Date());
  const { get } = useSettings();
  const { data: health } = useFetch(
    api.demo.getHealth,
    [],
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

  const status = healthText(health);

  return (
    <footer className='flex h-cell shrink-0 gap-cells-2 whitespace-pre'>
      <span className='flex min-w-0 flex-1 select-none text-border'>
        <span className='w-cell shrink-0'>└</span>
        <Rule nav />
        <Rule start='┴' />
      </span>
      <span
        className={Format.tone(status.tone)}
        data-testid='health-badge'>
        {status.label}
      </span>
      <time
        className='flex gap-cells-2 tabular-nums'
        data-testid='clock'
        dateTime={now.toISOString()}>
        <span className='text-foreground-muted'>
          {Format.shortDate(now)}
        </span>
        <span className='text-foreground'>
          {now.toLocaleTimeString(
            [],
            { hour: '2-digit', minute: '2-digit', hour12: get('appearance.clock') === '12h' },
          )}
        </span>
        <span className='text-foreground-muted'>
          {Format.utcTime(now)}
        </span>
      </time>
      <span className='select-none text-border'>
        ─┘
      </span>
    </footer>
  );
}

export default StatusLine;
