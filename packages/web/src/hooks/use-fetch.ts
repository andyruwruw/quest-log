// Packages
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

/**
 * Result of a {@link useFetch} call.
 */
export interface UseFetchResult<T> {
  /**
   * The fetched data, or `null` before the first successful response.
   */
  data: T | null;

  /**
   * Whether a fetch is currently in flight.
   */
  loading: boolean;

  /**
   * The error thrown by the last fetch attempt, or `null` if none.
   */
  error: Error | null;

  /**
   * Manually trigger a refetch. Returns the fetched value or `null` if the
   * fetcher was skipped (see `enabled`).
   *
   * @returns {Promise<T | null>} The fetched data, or `null` if skipped.
   */
  reload: () => Promise<T | null>;

  /**
   * Imperatively update the cached data (useful for optimistic updates).
   *
   * @param {T | null | ((prev: T | null) => T | null)} next - The new value or updater function.
   */
  setData: (next: T | null | ((prev: T | null) => T | null)) => void,
}

/**
 * Options for {@link useFetch}.
 */
export interface UseFetchOptions {
  /**
   * When `false`, the fetcher is not invoked automatically. Useful when the
   * request depends on values that may be null (e.g. an active workspace).
   * Defaults to `true`.
   */
  enabled?: boolean,
}

/**
 * Runs an async fetcher and tracks its data, loading, and error state.
 *
 * Replaces the common pattern of `useState` for data/loading/error plus a
 * `useCallback` fetcher plus a `useEffect` that triggers it. The fetcher is
 * re-run whenever `deps` change (they are passed through to the internal
 * `useCallback`). Late responses from stale invocations are discarded.
 *
 * @template T
 * @param {() => Promise<T>} fetcher - The async function that produces data.
 * @param {ReadonlyArray<unknown>} deps - Dependencies that, when changed, trigger a refetch.
 * @param {UseFetchOptions} [options] - Optional behavior flags.
 * @returns {UseFetchResult<T>} The current data, status, and a reload function.
 */
export function useFetch<T>(
  fetcher: () => Promise<T>,
  deps: ReadonlyArray<unknown>,
  options?: UseFetchOptions,
): UseFetchResult<T> {
  const enabled = options?.enabled ?? true;

  const [
    data,
    setData,
  ] = useState<T | null>(null);
  const [
    loading,
    setLoading,
  ] = useState<boolean>(enabled);
  const [
    error,
    setError,
  ] = useState<Error | null>(null);

  const _requestId = useRef(0);
  const _mounted = useRef(true);

  useEffect(
    (): () => void => {
      _mounted.current = true;
      return (): void => {
        _mounted.current = false;
      };
    },
    [_mounted],
  );

  const reload = useCallback(
    async (): Promise<T | null> => {
      if (!enabled) {
        return null;
      }

      const current = ++_requestId.current;
      setLoading(true);
      setError(null);
      try {
        const result = await fetcher();
        if (_mounted.current && current === _requestId.current) {
          setData(result);
        }
        return result;
      } catch (err) {
        if (_mounted.current && current === _requestId.current) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
        return null;
      } finally {
        if (_mounted.current && current === _requestId.current) {
          setLoading(false);
        }
      }
    },
    [
      enabled,
      ...deps,
      _mounted,
      _requestId,
      setData,
      setError,
      setLoading,
    ],
  );

  useEffect(
    (): void => {
      if (enabled) {
        void reload();
      } else {
        setLoading(false);
      }
    },
    [
      reload,
      enabled,
      setLoading,
    ],
  );

  return {
    data,
    loading,
    error,
    reload,
    setData,
  };
}

export default useFetch;
