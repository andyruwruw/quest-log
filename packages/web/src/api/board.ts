// Types
import type {
  Item,
  Todo,
} from '@quest-log/sdk';
import type { Health } from '../types/demo';

/**
 * Reads JSON from the quest-log server.
 *
 * @template T
 * @param {string} path - Path on the server, starting with `/api/`.
 * @returns {Promise<T>} The parsed body.
 */
const read = async <T>(path: string): Promise<T> => {
  const response = await fetch(path).catch((): null => null);
  const body = await response?.json().catch((): null => null) as T | { error?: string } | null | undefined;
  if (response?.ok) {
    return body as T;
  }
  // The dev proxy answers a down server with a 500 and no JSON body.
  throw new Error((body as { error?: string } | null | undefined)?.error ?? 'can\'t reach the quest-log server');
};

/**
 * Feed items.
 *
 * @returns {Promise<Item[]>} Items, newest first.
 */
const listItems = (): Promise<Item[]> => read<Item[]>('/api/items');

/**
 * Todos.
 *
 * @returns {Promise<Todo[]>} Todos, unfinished ones first, then most recently active.
 */
const listTodos = (): Promise<Todo[]> => read<Todo[]>('/api/todos');

/**
 * Server health. Plugin and provider counts stay zero until the plugin host exists.
 *
 * @returns {Promise<Health>} Health summary.
 */
const getHealth = async (): Promise<Health> => {
  const serverUp = await read('/api/health').then(
    (): boolean => true,
    (): boolean => false,
  );
  return {
    serverUp,
    pluginErrors: 0,
    staleProviders: 0,
  };
};

export default {
  getHealth,
  listItems,
  listTodos,
};
