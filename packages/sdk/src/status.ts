export type StatusState = 'ok' | 'warning' | 'error' | 'running' | 'pending' | 'unknown';

export interface StatusRow {
  label: string;
  state: StatusState;
  detail?: string;
  link?: string;
}

export interface StatusSource {
  poll(): Promise<StatusRow[]>;
}
