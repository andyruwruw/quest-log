import {
  describe,
  expect,
  it,
} from 'vitest';

import { Format } from '../../src/helpers/format';
import { Projects } from '../../src/helpers/projects';

import type { Item } from '@quest-log/sdk';
import type {
  Quest,
  SessionRecord,
  WorkItem,
} from '../../src/types/demo';

const quest = (id: string, lastActivity: string): Quest => ({ id, name: id, members: [], createdAt: '2026-12-01T00:00:00Z', lastActivity });
const item = (id: string, questId: string, kind: Item['kind'], createdAt: string, state?: string): Item => ({ id, questId, kind, title: id, source: {}, createdAt, pinned: false, state });

describe('Projects.summarize', () => {
  const quests = [quest('a', '2026-12-17T00:00:00Z'), quest('b', '2026-12-18T00:00:00Z')];
  const items = [
    item('i-1', 'a', 'ask', '2026-12-17T01:00:00Z', 'open'),
    item('i-2', 'a', 'ask', '2026-12-17T02:00:00Z', 'answered'),
    { ...item('i-3', 'a', 'link', '2026-12-17T03:00:00Z', 'open'), url: 'https://github.com/o/r/issues/3' },
    { ...item('i-4', 'a', 'link', '2026-12-17T04:00:00Z'), url: 'https://github.com/o/r/pull/4' },
    { ...item('i-7', 'a', 'link', '2026-12-17T06:00:00Z'), url: 'https://docs.example/x' },
    item('i-5', 'a', 'artifact', '2026-12-17T05:00:00Z'),
    item('i-6', 'b', 'panel', '2026-12-18T01:00:00Z'),
  ];
  const session = (id: string, status: SessionRecord['status'], lastActive: string): SessionRecord => ({ id, questId: 'a', agent: 'x', model: 'm', status, task: id, startedAt: lastActive, lastActive, tokens: 0, cost: 0 });
  const todo = (id: string, status: WorkItem['status'], lastActive: string): WorkItem => ({ id, questId: 'a', title: id, status, owner: 'x', lastActive });
  const [b, a] = Projects.summarize({
    quests,
    items,
    links: [{ itemId: 'i-4', state: 'merged', checks: 'pass', fetchedAt: '2026-12-18T00:00:00Z' }],
    sessions: [session('s-1', 'ended', '2026-12-17T09:00:00Z'), session('s-2', 'idle', '2026-12-17T01:00:00Z'), session('s-3', 'running', '2026-12-17T02:00:00Z')],
    todos: [todo('w-1', 'done', '2026-12-17T09:00:00Z'), todo('w-2', 'pending', '2026-12-17T01:00:00Z'), todo('w-3', 'error', '2026-12-17T00:00:00Z')],
  });

  it('orders by last activity and sorts items newest first', () => {
    expect([b?.quest.id, a?.quest.id]).toEqual(['b', 'a']);
    expect(a?.items.map((i: Item) => i.id)).toEqual(['i-7', 'i-5', 'i-4', 'i-3', 'i-2', 'i-1']);
  });

  it('keeps open asks and splits pull requests from other links', () => {
    expect(a?.asks.map((i: Item) => i.id)).toEqual(['i-1']);
    expect(a?.prs.map((l) => [l.item.id, l.state, l.checks])).toEqual([['i-4', 'merged', 'pass']]);
    expect(a?.links.map((l) => [l.item.id, l.state])).toEqual([['i-7', ''], ['i-3', 'open']]);
    expect(b?.shelf.map((i: Item) => i.id)).toEqual(['i-6']);
  });

  it('puts open sessions and unfinished todos first', () => {
    expect(a?.sessions.map((s: SessionRecord) => s.id)).toEqual(['s-3', 's-2', 's-1']);
    expect(a?.todos.map((t: WorkItem) => t.id)).toEqual(['w-3', 'w-2', 'w-1']);
    expect(b?.sessions).toEqual([]);
  });

  it('reads pull request numbers, titles and hosts', () => {
    const pr = { ...item('i-9', 'a', 'link', '2026-12-17T00:00:00Z'), title: 'PR #483: webhook backoff', url: 'https://github.com/o/r/pull/483' };
    expect([Projects.pullNumber(pr), Projects.pullTitle(pr), Projects.host(pr)]).toEqual(['#483', 'webhook backoff', 'github.com']);
    expect(Projects.host(item('i-10', 'a', 'link', '2026-12-17T00:00:00Z'))).toBe('');
  });

  it('counts values, most common first, skipping empty ones', () => {
    expect(Projects.counts(['merged', 'open', '', 'open'])).toBe('2 open · 1 merged');
  });
});

describe('Format.ago', () => {
  const now = new Date('2026-12-18T10:10:00Z');

  it('uses the largest whole unit', () => {
    expect(['10:09:40', '09:58', '07:10'].map((t: string) => Format.ago(`2026-12-18T${t.length > 5 ? t : `${t}:00`}Z`, now))).toEqual(['now', '12m', '3h']);
    expect(Format.ago('2026-12-15T10:10:00Z', now)).toBe('3d');
    expect(Format.ago('2026-11-20T10:10:00Z', now)).toBe('4w');
  });
});

describe('Format.count', () => {
  it('pluralizes unless one', () => {
    expect([0, 1, 2].map((n: number) => Format.count(n, 'ask'))).toEqual(['0 asks', '1 ask', '2 asks']);
  });
});
