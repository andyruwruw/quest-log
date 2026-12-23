// Types
import type { Item } from '@quest-log/sdk';
import type { Paint } from './paint';
import type {
  CheckState,
  LinkState,
  Quest,
  SessionRecord,
  SessionStatus,
  WorkItem,
  WorkStatus,
} from '../types/demo';

/**
 * A link item with its resolved state.
 */
export interface LinkRow {
  /**
   * Link item.
   */
  item: Item;

  /**
   * State such as `open` or `merged`, the item's own state when the
   * resolver has not seen it, or empty when the link has none.
   */
  state: string;

  /**
   * Check status, for pull requests.
   */
  checks?: CheckState;
}

/**
 * Everything the projects page groups by quest.
 */
export interface ProjectSources {
  /**
   * Quests.
   */
  quests: Quest[];

  /**
   * Items across quests.
   */
  items: Item[];

  /**
   * Resolved link state.
   */
  links: LinkState[];

  /**
   * Agent sessions across quests.
   */
  sessions: SessionRecord[];

  /**
   * Work board rows across quests.
   */
  todos: WorkItem[];
}

/**
 * One quest with what the projects page shows for it.
 */
export interface ProjectSummary {
  /**
   * Quest.
   */
  quest: Quest;

  /**
   * Every item, newest first.
   */
  items: Item[];

  /**
   * Asks still waiting on an answer, newest first.
   */
  asks: Item[];

  /**
   * Pull requests with state, newest first.
   */
  prs: LinkRow[];

  /**
   * Other links, such as issues, tickets and docs, newest first.
   */
  links: LinkRow[];

  /**
   * Artifacts and panels, newest first.
   */
  shelf: Item[];

  /**
   * Sessions, open ones first, then by last activity.
   */
  sessions: SessionRecord[];

  /**
   * Board rows, unfinished ones first, then by last activity.
   */
  todos: WorkItem[];
}

/**
 * Groups items, sessions and todos under quests and reads link state.
 */
export class Projects {
  private static readonly _PULL = /\/pulls?\/(\d+)/;

  private static readonly _PR_PREFIX = /^PR #\d+:\s*/;

  private static readonly _STATE_COLORS: Record<string, Paint> = {
    open: 'ok',
    draft: 'subtle',
    merged: '#a78bfa',
    closed: 'muted',
  };

  private static readonly _CHECK_COLORS: Record<CheckState, Paint> = {
    pass: 'ok',
    fail: 'error',
    pending: 'warn',
  };

  private static readonly _CHECK_LABELS: Record<CheckState, string> = {
    pass: 'passing',
    fail: 'failing',
    pending: 'pending',
  };

  private static readonly _SESSION_COLORS: Record<SessionStatus, Paint> = {
    running: 'accent',
    waiting: 'warn',
    idle: 'muted',
    ended: 'subtle',
  };

  private static readonly _SESSION_ORDER: Record<SessionStatus, number> = {
    running: 0,
    waiting: 1,
    idle: 2,
    ended: 3,
  };

  private static readonly _TODO_ORDER: Record<WorkStatus, number> = {
    error: 0,
    running: 1,
    pending: 2,
    done: 3,
  };

  /**
   * A summary per quest, most recently active first.
   *
   * @param {ProjectSources} sources - Quests and what belongs to them.
   * @returns {ProjectSummary[]} Summaries.
   */
  static summarize(sources: ProjectSources): ProjectSummary[] {
    const state = new Map(sources.links.map((link: LinkState): [string, LinkState] => [link.itemId, link]));
    return sources.quests
      .map((quest: Quest): ProjectSummary => {
        const own = sources.items
          .filter((item: Item): boolean => item.questId === quest.id)
          .sort((a: Item, b: Item): number => b.createdAt.localeCompare(a.createdAt));
        const linkRows = own
          .filter((item: Item): boolean => item.kind === 'link')
          .map((item: Item): LinkRow => ({
            item,
            state: state.get(item.id)?.state ?? item.state ?? '',
            checks: state.get(item.id)?.checks,
          }));
        return {
          quest,
          items: own,
          asks: own.filter((item: Item): boolean => item.kind === 'ask' && item.state === 'open'),
          prs: linkRows.filter((row: LinkRow): boolean => Projects.isPull(row.item)),
          links: linkRows.filter((row: LinkRow): boolean => !Projects.isPull(row.item)),
          shelf: own.filter((item: Item): boolean => item.kind === 'artifact' || item.kind === 'panel'),
          sessions: sources.sessions
            .filter((s: SessionRecord): boolean => s.questId === quest.id)
            .sort((a: SessionRecord, b: SessionRecord): number => Projects._SESSION_ORDER[a.status] - Projects._SESSION_ORDER[b.status] || b.lastActive.localeCompare(a.lastActive)),
          todos: sources.todos
            .filter((t: WorkItem): boolean => t.questId === quest.id)
            .sort((a: WorkItem, b: WorkItem): number => Projects._TODO_ORDER[a.status] - Projects._TODO_ORDER[b.status] || b.lastActive.localeCompare(a.lastActive)),
        };
      })
      .sort((a: ProjectSummary, b: ProjectSummary): number => b.quest.lastActivity.localeCompare(a.quest.lastActivity));
  }

  /**
   * Whether a link item points at a pull request.
   *
   * @param {Item} item - Link item.
   * @returns {boolean} True for pull requests.
   */
  static isPull(item: Item): boolean {
    return Projects._PULL.test(item.url ?? '');
  }

  /**
   * A pull request's number, such as `#483`.
   *
   * @param {Item} item - Pull request item.
   * @returns {string} Number, or empty when the URL has none.
   */
  static pullNumber(item: Item): string {
    const match = Projects._PULL.exec(item.url ?? '');
    return match ? `#${match[1]}` : '';
  }

  /**
   * A pull request's title without its `PR #N:` prefix.
   *
   * @param {Item} item - Pull request item.
   * @returns {string} Title.
   */
  static pullTitle(item: Item): string {
    return item.title.replace(Projects._PR_PREFIX, '');
  }

  /**
   * The host a link points at, such as `github.com`.
   *
   * @param {Item} item - Link item.
   * @returns {string} Host, or empty when the URL is missing or invalid.
   */
  static host(item: Item): string {
    try {
      return new URL(item.url ?? '').host;
    } catch {
      return '';
    }
  }

  /**
   * Whether a link is still open, including drafts.
   *
   * @param {LinkRow} row - Link.
   * @returns {boolean} True while open or draft.
   */
  static isOpen(row: LinkRow): boolean {
    return row.state === 'open' || row.state === 'draft';
  }

  /**
   * Whether a session is still open.
   *
   * @param {SessionRecord} session - Session.
   * @returns {boolean} True until it ends.
   */
  static isLive(session: SessionRecord): boolean {
    return session.status !== 'ended';
  }

  /**
   * Counts of each value, most common first, such as `2 open · 1 merged`.
   * Empty values are skipped.
   *
   * @param {string[]} values - Values to count.
   * @returns {string} Counts.
   */
  static counts(values: string[]): string {
    const counts = new Map<string, number>();
    for (const value of values.filter(Boolean)) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a: [string, number], b: [string, number]): number => b[1] - a[1])
      .map(([value, n]: [string, number]): string => `${n} ${value}`)
      .join(' · ');
  }

  /**
   * Color for a link state.
   *
   * @param {string} state - Link state.
   * @returns {Paint} Color.
   */
  static stateColor(state: string): Paint {
    return Projects._STATE_COLORS[state] ?? 'muted';
  }

  /**
   * Color for a check status.
   *
   * @param {CheckState} checks - Check status.
   * @returns {Paint} Color.
   */
  static checkColor(checks: CheckState): Paint {
    return Projects._CHECK_COLORS[checks];
  }

  /**
   * Label for a check status, such as `passing`.
   *
   * @param {CheckState} checks - Check status.
   * @returns {string} Label.
   */
  static checkLabel(checks: CheckState): string {
    return Projects._CHECK_LABELS[checks];
  }

  /**
   * Color for a session status.
   *
   * @param {SessionStatus} status - Session status.
   * @returns {Paint} Color.
   */
  static sessionColor(status: SessionStatus): Paint {
    return Projects._SESSION_COLORS[status];
  }
}
