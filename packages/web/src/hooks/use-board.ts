// Packages
import { useEffect } from 'react';

// Local Imports
import { LiveEvents } from '../helpers/live-events';
import { useFetch } from './use-fetch';

// Types
import type { LiveTopic } from '../helpers/live-events';
import type { UseFetchResult } from './use-fetch';

/**
 * Runs a fetcher and runs it again whenever the server reports a change.
 * `data` keeps its last value during a refetch, so show a loading state on
 * `!data` rather than on `loading`.
 *
 * @template T
 * @param {() => Promise<T>} fetcher - A stable function, such as `api.board.listTodos`.
 * @param {LiveTopic} topic - What the data depends on.
 * @returns {UseFetchResult<T>} The current data, status, and a reload function.
 */
export function useBoard<T>(
  fetcher: () => Promise<T>,
  topic: LiveTopic,
): UseFetchResult<T> {
  const result = useFetch(
    fetcher,
    [fetcher],
  );
  const { reload } = result;

  useEffect(
    (): () => void => LiveEvents.subscribe(
      topic,
      (): void => void reload(),
    ),
    [
      reload,
      topic,
    ],
  );

  return result;
}

export default useBoard;
