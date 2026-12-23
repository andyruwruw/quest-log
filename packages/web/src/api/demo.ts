// Local Imports
import items from '@demo-fixtures/items.json';
import quests from '@demo-fixtures/quests.json';
import sessions from '@demo-fixtures/sessions.json';
import status from '@demo-fixtures/status.json';
import usage from '@demo-fixtures/usage.json';
import work from '@demo-fixtures/work.json';

// Types
import type {
  DemoQuests,
  DemoUsage,
  DemoWork,
  Health,
  Item,
  SessionRecord,
  StatusRow,
} from '../types/demo';

/**
 * Feed items. Reads the demo fixtures until the server lands in M2a.
 *
 * @returns {Promise<Item[]>} Items, newest first.
 */
const listItems = async (): Promise<Item[]> => {
  return items as Item[];
};

/**
 * Status rows from the demo status source.
 *
 * @returns {Promise<StatusRow[]>} Status rows.
 */
const listStatus = async (): Promise<StatusRow[]> => {
  return status as StatusRow[];
};

/**
 * Agent sessions across quests.
 *
 * @returns {Promise<SessionRecord[]>} Sessions.
 */
const listSessions = async (): Promise<SessionRecord[]> => {
  return sessions as SessionRecord[];
};

/**
 * Demo usage data.
 *
 * @returns {Promise<DemoUsage>} Usage summary, per-quest spend, live sessions, budget.
 */
const getUsage = async (): Promise<DemoUsage> => {
  return usage as DemoUsage;
};

/**
 * Demo quests and resolved link state.
 *
 * @returns {Promise<DemoQuests>} Quests and link state.
 */
const getQuests = async (): Promise<DemoQuests> => {
  return quests as DemoQuests;
};

/**
 * Demo work board and agents.
 *
 * @returns {Promise<DemoWork>} Board rows and agents.
 */
const getWork = async (): Promise<DemoWork> => {
  return work as DemoWork;
};

/**
 * Static health stub until `/api/health` exists.
 *
 * @returns {Promise<Health>} Health summary.
 */
const getHealth = async (): Promise<Health> => {
  return {
    serverUp: true,
    pluginErrors: 0,
    staleProviders: 0,
  };
};

export default {
  getHealth,
  getQuests,
  getUsage,
  getWork,
  listItems,
  listSessions,
  listStatus,
};
