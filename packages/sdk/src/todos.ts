import type { AgentContext, ItemSource } from './items.js';

export type TodoStatus = 'pending' | 'running' | 'done' | 'error';

export interface NewTodo {
  title: string;
  status?: TodoStatus;
  owner?: string;
  waitingOn?: string;
  category?: string;
  labels?: string[];
  due?: string;
  context?: AgentContext;
}

export interface TodoPatch {
  title?: string;
  status?: TodoStatus;
  owner?: string | null;
  waitingOn?: string | null;
  category?: string | null;
  labels?: string[];
  due?: string | null;
}

export interface Todo {
  id: string;
  title: string;
  status: TodoStatus;
  owner?: string;
  waitingOn?: string;
  category?: string;
  labels: string[];
  // A local calendar date, YYYY-MM-DD.
  due?: string;
  source: ItemSource;
  createdAt: string;
  lastActive: string;
}
