// Packages
import {
  useEffect,
  useState,
} from 'react';

// Local Imports
import { CLOCK_TICK_MS } from '../config';
import { Due } from '../helpers/due';

/**
 * The local date, re-rendering when it changes at midnight.
 *
 * @returns {string} Date as `YYYY-MM-DD`.
 */
export function useToday(): string {
  const [
    today,
    setToday,
  ] = useState<string>(Due.today());

  useEffect(
    (): () => void => {
      const timer = setInterval(
        (): void => setToday(Due.today()),
        CLOCK_TICK_MS,
      );
      return (): void => clearInterval(timer);
    },
    [],
  );

  return today;
}

export default useToday;
