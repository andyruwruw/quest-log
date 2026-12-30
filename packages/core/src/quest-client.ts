import { ConfigFile } from './config-file.js';
import { Paths } from './paths.js';
import { TokenFile } from './token-file.js';

import type {
  Item,
  NewItem,
  NewTodo,
  QuestSummary,
  Todo,
  TodoPatch,
} from '@quest-log/sdk';
import type { ItemFilter, TodoFilter } from './schemas.js';

export type QuestClientFailure = 'unreachable' | 'auth' | 'rejected';

export class QuestClientError extends Error {
  readonly failure: QuestClientFailure;

  constructor(failure: QuestClientFailure, message: string) {
    super(message);
    this.failure = failure;
  }
}

export class QuestClient {
  private static readonly _TIMEOUT_MS = 10_000;

  private readonly _url: string;

  private readonly _token: string;

  constructor(url: string, token: string) {
    this._url = url.replace(/\/+$/, '');
    this._token = token;
  }

  // QUEST_LOG_URL and QUEST_LOG_TOKEN point at a server on another device; without them this device's own config is used.
  static async fromEnvironment(env: NodeJS.ProcessEnv = process.env): Promise<QuestClient> {
    const paths = Paths.resolve(env);
    const token = env.QUEST_LOG_TOKEN ?? await new TokenFile(paths.tokenFile).read();
    if (!token) {
      throw new QuestClientError('auth', `No quest-log token. Set QUEST_LOG_TOKEN, or start the server on this device to create ${paths.tokenFile}.`);
    }
    if (env.QUEST_LOG_URL) {
      return new QuestClient(env.QUEST_LOG_URL, token);
    }
    const { host, port } = await ConfigFile.load(paths, env);
    return new QuestClient(`http://${host === '0.0.0.0' || host === '::' ? '127.0.0.1' : host}:${port}`, token);
  }

  addItem(input: NewItem): Promise<Item> {
    return this._send('POST', '/api/items', input);
  }

  listItems(filter: ItemFilter = {}): Promise<Item[]> {
    return this._send('GET', `/api/items${QuestClient._query(filter)}`);
  }

  listQuests(): Promise<QuestSummary[]> {
    return this._send('GET', '/api/quests');
  }

  addTodo(input: NewTodo): Promise<Todo> {
    return this._send('POST', '/api/todos', input);
  }

  updateTodo(id: string, patch: TodoPatch): Promise<Todo> {
    return this._send('PATCH', `/api/todos/${encodeURIComponent(id)}`, patch);
  }

  listTodos(filter: TodoFilter = {}): Promise<Todo[]> {
    return this._send('GET', `/api/todos${QuestClient._query(filter)}`);
  }

  private async _send<T>(method: string, path: string, body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${this._url}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this._token}`,
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? null : JSON.stringify(body),
        signal: AbortSignal.timeout(QuestClient._TIMEOUT_MS),
      });
    } catch {
      throw new QuestClientError('unreachable', `Can't reach the quest-log server at ${this._url}`);
    }
    const payload = await response.json().catch((): unknown => null) as { error?: string } | null;
    if (response.ok) {
      return payload as T;
    }
    throw new QuestClientError(
      response.status === 401 ? 'auth' : 'rejected',
      payload?.error ?? `quest-log answered ${response.status}`,
    );
  }

  private static _query(filter: ItemFilter | TodoFilter): string {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(filter)) {
      if (value !== undefined) {
        query.set(key, String(value));
      }
    }
    return query.size > 0 ? `?${query}` : '';
  }
}
