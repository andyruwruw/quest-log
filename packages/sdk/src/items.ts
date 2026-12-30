export type ItemKind = 'ask' | 'done' | 'note' | 'panel' | 'artifact' | 'link';

export interface AgentContext {
  cwd: string;
  sessionId?: string;
  agent?: string;
  env?: Record<string, string>;
}

export interface ItemSource {
  agent?: string;
  session?: string;
  cwd?: string;
}

export interface NewItem {
  kind: ItemKind;
  title: string;
  body?: string;
  url?: string;
  quest?: string;
  pinned?: boolean;
  context?: AgentContext;
}

export interface Item {
  id: string;
  questId: string;
  kind: ItemKind;
  title: string;
  body?: string;
  url?: string;
  source: ItemSource;
  createdAt: string;
  expiresAt?: string;
  pinned: boolean;
  state?: string;
}

export interface QuestSummary {
  id: string;
  items: number;
  lastActivity: string;
}
