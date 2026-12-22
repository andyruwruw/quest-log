import type { NewItem } from './items.js';
import type { StatusSource } from './status.js';

export interface Logger {
  debug(message: string, data?: unknown): void;
  info(message: string, data?: unknown): void;
  warn(message: string, data?: unknown): void;
  error(message: string, data?: unknown): void;
}

export interface KeyValue {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface SecretStore {
  get(key: string): Promise<string | undefined>;
}

export interface PluginContext {
  config: unknown;
  secrets: SecretStore;
  store: KeyValue;
  schedule(everyMs: number, fn: () => Promise<void>): void;
  push(item: NewItem): void;
  log: Logger;
}

export interface Registrations {
  status?: StatusSource[];
}

export interface Plugin {
  id: string;
  setup(ctx: PluginContext): Promise<Registrations>;
}
