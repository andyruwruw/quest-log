import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { QuestName } from '../src/quest-name.js';
import { Store } from '../src/store.js';

describe('QuestName', () => {
  it('prefers the given name, then the folder, then inbox', () => {
    expect(QuestName.of({ quest: 'Quest Log!', context: { cwd: '/a/other' } })).toBe('quest-log');
    expect(QuestName.of({ context: { cwd: '/Users/me/Github/billing-api/' } })).toBe('billing-api');
    expect(QuestName.of({ context: { cwd: 'C:\\src\\Docs Refresh' } })).toBe('docs-refresh');
    expect(QuestName.of({ context: { cwd: '' } })).toBe('inbox');
    expect(QuestName.of({ quest: '!!!' })).toBe('inbox');
  });

  it('keeps letters from any script and drops accents', () => {
    expect(QuestName.slug('Café 東京')).toBe('cafe-東京');
  });
});

describe('Store', () => {
  let dir: string;
  let store: Store;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'ql-store-'));
    store = new Store(path.join(dir, 'test.sqlite'));
  });

  afterEach(async () => {
    store.close();
    await rm(dir, { recursive: true, force: true });
  });

  it('lists items newest first and filters them', () => {
    store.addItem({ kind: 'note', title: 'First', body: 'About Webhooks', quest: 'billing api' }, new Date(1000));
    store.addItem({ kind: 'ask', title: 'Second', context: { cwd: '/x/quest-log', agent: 'claude' } }, new Date(2000));
    expect(store.listItems().map((item) => item.title)).toEqual(['Second', 'First']);
    expect(store.listItems()[0]).toMatchObject({ questId: 'quest-log', state: 'open', source: { agent: 'claude' } });
    expect(store.listItems({ quest: 'Billing API' })).toHaveLength(1);
    expect(store.listItems({ q: 'webhooks' })).toHaveLength(1);
    expect(store.listItems({ q: '%' })).toHaveLength(0);
    expect(store.listItems({ kind: 'done' })).toHaveLength(0);
    expect(store.listItems({ limit: 1 })).toHaveLength(1);
  });

  it('summarizes quests by last activity', () => {
    store.addItem({ kind: 'note', title: 'a', quest: 'one' }, new Date(1000));
    store.addItem({ kind: 'note', title: 'b', quest: 'two' }, new Date(2000));
    store.addItem({ kind: 'note', title: 'c', quest: 'one' }, new Date(3000));
    expect(store.listQuests()).toEqual([
      { id: 'one', items: 2, lastActivity: new Date(3000).toISOString() },
      { id: 'two', items: 1, lastActivity: new Date(2000).toISOString() },
    ]);
  });

  it('changes only the todo fields sent, and null clears', () => {
    const todo = store.addTodo({ title: 'Ship it', owner: 'andrew', waitingOn: 'review' }, new Date(1000));
    const running = store.updateTodo(todo.id, { status: 'running' }, new Date(2000));
    expect(running).toMatchObject({ title: 'Ship it', owner: 'andrew', waitingOn: 'review', status: 'running' });
    expect(running?.lastActive).toBe(new Date(2000).toISOString());
    expect(store.updateTodo(todo.id, { waitingOn: null })).not.toHaveProperty('waitingOn');
    expect(store.updateTodo('t-missing', { status: 'done' })).toBeUndefined();
  });

  it('keeps category, labels and deadline, and always returns labels', () => {
    expect(store.addTodo({ title: 'plain' }).labels).toEqual([]);
    const todo = store.addTodo({ title: 'Book', category: 'wedding', labels: ['venue', 'call'], due: '2027-01-15' });
    expect(store.listTodos().find((t) => t.id === todo.id)).toEqual(todo);
    expect(todo).toMatchObject({ category: 'wedding', labels: ['venue', 'call'], due: '2027-01-15' });
    expect(store.updateTodo(todo.id, { status: 'running' })).toMatchObject({ category: 'wedding', labels: ['venue', 'call'], due: '2027-01-15' });
    const cleared = store.updateTodo(todo.id, { category: null, labels: [], due: null });
    expect(cleared?.labels).toEqual([]);
    expect(cleared).not.toHaveProperty('category');
    expect(cleared).not.toHaveProperty('due');
  });

  it('upgrades a version 1 database and keeps its todos', () => {
    const file = path.join(dir, 'v1.sqlite');
    const old = new DatabaseSync(file);
    old.exec(`
      CREATE TABLE items (id TEXT PRIMARY KEY) STRICT;
      CREATE TABLE todos (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, status TEXT NOT NULL, owner TEXT, waiting_on TEXT,
        agent TEXT, session TEXT, cwd TEXT, created_at TEXT NOT NULL, last_active TEXT NOT NULL
      ) STRICT;
      INSERT INTO todos (id, title, status, created_at, last_active) VALUES ('t-1', 'old', 'pending', '2026-12-29', '2026-12-29');
      PRAGMA user_version = 1;
    `);
    old.close();
    const upgraded = new Store(file);
    expect(upgraded.listTodos()).toMatchObject([{ id: 't-1', title: 'old', labels: [] }]);
    expect(upgraded.updateTodo('t-1', { due: '2027-01-15' })).toMatchObject({ due: '2027-01-15' });
    upgraded.close();
  });

  it('puts finished todos last', () => {
    const first = store.addTodo({ title: 'old' }, new Date(1000));
    store.addTodo({ title: 'new' }, new Date(2000));
    store.updateTodo(first.id, { status: 'done' }, new Date(3000));
    expect(store.listTodos().map((todo) => todo.title)).toEqual(['new', 'old']);
    expect(store.listTodos({ status: 'done' })).toHaveLength(1);
  });

  it('keeps its data when reopened', () => {
    store.addTodo({ title: 'kept' });
    store.close();
    store = new Store(path.join(dir, 'test.sqlite'));
    expect(store.listTodos()).toHaveLength(1);
  });
});
