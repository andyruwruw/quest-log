/**
 * What can change: the item feed, the todos, or the connection to the server itself.
 */
export type LiveTopic = 'items' | 'todos' | 'connection';

/**
 * One event stream from the server, shared by every listener on the page.
 * Browsers allow only a few connections per host, so each hook must not open
 * its own.
 */
export class LiveEvents {
  /**
   * Topics the server sends by name.
   */
  private static readonly _SERVER_TOPICS: LiveTopic[] = ['items', 'todos'];

  /**
   * How long to wait before replacing a stream the browser gave up on, in milliseconds.
   */
  private static readonly _RETRY_MS = 3000;

  /**
   * Listeners by topic.
   */
  private static readonly _listeners = new Map<LiveTopic, Set<() => void>>();

  /**
   * The open stream, while anything listens.
   */
  private static _source: EventSource | null = null;

  /**
   * Pending retry timer.
   */
  private static _retry: ReturnType<typeof setTimeout> | undefined;

  /**
   * Calls a listener whenever a topic may have changed, including after a
   * reconnect, since changes may have been missed in between.
   *
   * @param {LiveTopic} topic - Topic to follow.
   * @param {() => void} listener - Called on each change.
   * @returns {() => void} Stops listening.
   */
  static subscribe(topic: LiveTopic, listener: () => void): () => void {
    const listeners = LiveEvents._listeners.get(topic) ?? new Set();
    listeners.add(listener);
    LiveEvents._listeners.set(topic, listeners);
    if (!LiveEvents._source && LiveEvents._retry === undefined) {
      LiveEvents._open();
    }
    return (): void => {
      listeners.delete(listener);
      if ([...LiveEvents._listeners.values()].every((set: Set<() => void>): boolean => set.size === 0)) {
        LiveEvents._close();
      }
    };
  }

  /**
   * Opens the stream.
   */
  private static _open(): void {
    const source = new EventSource('/api/events');
    LiveEvents._source = source;
    for (const topic of LiveEvents._SERVER_TOPICS) {
      source.addEventListener(topic, (): void => LiveEvents._emit(topic));
    }
    source.onopen = (): void => {
      for (const topic of LiveEvents._listeners.keys()) {
        LiveEvents._emit(topic);
      }
    };
    source.onerror = (): void => {
      LiveEvents._emit('connection');
      // The browser retries a dropped stream itself, but not one refused with an error status.
      if (source.readyState === EventSource.CLOSED && LiveEvents._source === source) {
        LiveEvents._source = null;
        LiveEvents._retry = setTimeout(
          (): void => {
            LiveEvents._retry = undefined;
            LiveEvents._open();
          },
          LiveEvents._RETRY_MS,
        );
      }
    };
  }

  /**
   * Closes the stream and cancels any retry.
   */
  private static _close(): void {
    clearTimeout(LiveEvents._retry);
    LiveEvents._retry = undefined;
    LiveEvents._source?.close();
    LiveEvents._source = null;
  }

  /**
   * Tells a topic's listeners to refetch.
   *
   * @param {LiveTopic} topic - Topic that changed.
   */
  private static _emit(topic: LiveTopic): void {
    for (const listener of LiveEvents._listeners.get(topic) ?? []) {
      listener();
    }
  }
}
