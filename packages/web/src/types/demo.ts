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
