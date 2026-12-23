import type {
  Item,
  StatusRow,
} from '@quest-log/sdk';

/**
 * One summary tile from the demo usage fixture.
 */
export interface UsageSummaryTile {
  /**
   * Range id such as `today` or `7d`.
   */
  range: string;

  /**
   * Display label for the range.
   */
  label: string;

  /**
   * Spend in USD.
   */
  spend: number;

  /**
   * Token count.
   */
  tokens: number;

  /**
   * Fractional change against the previous range.
   */
  delta: number;
}

/**
 * Spend and tokens for one day.
 */
export interface DayUsage {
  /**
   * Spend in USD.
   */
  cost: number;

  /**
   * Token count.
   */
  tokens: number;
}

/**
 * Daily spend and tokens for one workspace.
 */
export interface WorkspaceUsage {
  /**
   * Workspace name.
   */
  name: string;

  /**
   * Days, oldest first, the last entry today.
   */
  days: DayUsage[];
}

/**
 * Spend attributed to one quest.
 */
export interface QuestSpend {
  /**
   * Quest name.
   */
  quest: string;

  /**
   * Spend in USD.
   */
  spend: number;
}

/**
 * A running agent session.
 */
export interface LiveSession {
  /**
   * Session id.
   */
  session: string;

  /**
   * Quest the session belongs to.
   */
  quest: string;

  /**
   * Model family.
   */
  model: string;

  /**
   * Context window used, 0 to 100.
   */
  contextPct: number;

  /**
   * Spend rate in USD per hour.
   */
  burnPerHour: number;
}

/**
 * Demo usage fixture shape.
 */
export interface DemoUsage {
  /**
   * Summary tiles.
   */
  summary: UsageSummaryTile[];

  /**
   * Spend per quest.
   */
  byQuest: QuestSpend[];

  /**
   * Running sessions.
   */
  live: LiveSession[];

  /**
   * Spend and tokens per day, oldest first, the last entry today.
   */
  days?: DayUsage[];

  /**
   * Spend and tokens per day for each workspace, aligned with `days`.
   */
  workspaces?: WorkspaceUsage[];

  /**
   * Limits offered by the plugin and by the server, in USD per month.
   */
  limit?: {
    plugin?: number;
    server?: number;
  };

  /**
   * Tokens per hour today, hour 0 first.
   */
  hourlyTokens?: number[];

  /**
   * Agent activity by weekday (Monday first) then hour.
   */
  activity?: number[][];

  /**
   * Monthly budget.
   */
  budget: {
    monthly: number;
    spent: number;
  };
}

/**
 * One selector that puts items in a quest, such as a directory.
 */
export interface QuestMember {
  /**
   * Member kind, such as `dir` or `session`.
   */
  kind: string;

  /**
   * Key the kind matches on, such as a path.
   */
  key: string;
}

/**
 * A quest: a unit of work items are grouped under.
 */
export interface Quest {
  /**
   * Quest id.
   */
  id: string;

  /**
   * Display name.
   */
  name: string;

  /**
   * Selectors that route items here.
   */
  members: QuestMember[];

  /**
   * ISO timestamp of creation.
   */
  createdAt: string;

  /**
   * ISO timestamp of the newest item.
   */
  lastActivity: string;

  /**
   * ISO timestamp the quest was archived, when it was.
   */
  archivedAt?: string;
}

/**
 * Check status of a pull request.
 */
export type CheckState = 'pass' | 'fail' | 'pending';

/**
 * Live state a link resolver cached for a link item.
 */
export interface LinkState {
  /**
   * Link item id.
   */
  itemId: string;

  /**
   * State such as `open`, `draft`, `merged`, or `closed`.
   */
  state: string;

  /**
   * Check status, for pull requests.
   */
  checks?: CheckState;

  /**
   * ISO timestamp of the last resolve.
   */
  fetchedAt: string;
}

/**
 * Demo quests fixture shape.
 */
export interface DemoQuests {
  /**
   * Quests, archived included.
   */
  quests: Quest[];

  /**
   * Resolved link state.
   */
  links: LinkState[];
}

/**
 * State of an agent session: working, blocked on the user, open but quiet,
 * or closed.
 */
export type SessionStatus = 'running' | 'waiting' | 'idle' | 'ended';

/**
 * One agent session in a quest.
 */
export interface SessionRecord {
  /**
   * Short session id.
   */
  id: string;

  /**
   * Quest the session works in.
   */
  questId: string;

  /**
   * Agent name.
   */
  agent: string;

  /**
   * Model family.
   */
  model: string;

  /**
   * Status.
   */
  status: SessionStatus;

  /**
   * What the session is working on.
   */
  task: string;

  /**
   * ISO timestamp the session started.
   */
  startedAt: string;

  /**
   * ISO timestamp of its last activity.
   */
  lastActive: string;

  /**
   * Tokens used.
   */
  tokens: number;

  /**
   * Cost in dollars.
   */
  cost: number;

  /**
   * Context window used, in percent, while the session is open.
   */
  contextPct?: number;
}

/**
 * Status of a work board row or agent.
 */
export type WorkStatus = 'done' | 'running' | 'pending' | 'error';

/**
 * One work board row.
 */
export interface WorkItem {
  /**
   * Row id.
   */
  id: string;

  /**
   * Quest the row belongs to.
   */
  questId: string;

  /**
   * Title.
   */
  title: string;

  /**
   * Status.
   */
  status: WorkStatus;

  /**
   * Owner name.
   */
  owner: string;

  /**
   * ISO timestamp of last activity.
   */
  lastActive: string;

  /**
   * What the item waits on, if anything.
   */
  waitingOn?: string;
}

/**
 * One running agent.
 */
export interface AgentRun {
  /**
   * Agent id.
   */
  id: string;

  /**
   * Agent name.
   */
  name: string;

  /**
   * Quest the agent works on.
   */
  quest: string;

  /**
   * Status.
   */
  status: WorkStatus;

  /**
   * Current task.
   */
  task: string;
}

/**
 * Demo work fixture shape.
 */
export interface DemoWork {
  /**
   * Board rows.
   */
  board: WorkItem[];

  /**
   * Running agents.
   */
  agents: AgentRun[];
}

/**
 * Server health shown in the top bar badge.
 */
export interface Health {
  /**
   * Whether the server is reachable.
   */
  serverUp: boolean;

  /**
   * Plugins whose setup failed.
   */
  pluginErrors: number;

  /**
   * Providers currently serving stale data.
   */
  staleProviders: number;
}

export type {
  Item,
  StatusRow,
};
