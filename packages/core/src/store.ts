import { randomBytes } from 'node:crypto';

import { QuestName } from './quest-name.js';
import { Schemas } from './schemas.js';
import { SqliteStore } from './sqlite-store.js';

import type {
  AgentContext,
  Item,
  ItemKind,
  ItemSource,
  NewItem,
  NewTodo,
  QuestSummary,
  Todo,
  TodoPatch,
  TodoStatus,
} from '@quest-log/sdk';
import type { ItemFilter, TodoFilter } from './schemas.js';

interface SourceRow {
  agent: string | null;
  session: string | null;
  cwd: string | null;
}

interface ItemRow extends SourceRow {
  id: string;
  quest_id: string;
  kind: ItemKind;
  title: string;
  body: string | null;
  url: string | null;
  created_at: string;
  pinned: number;
  state: string | null;
}

interface TodoRow extends SourceRow {
  id: string;
  title: string;
  status: TodoStatus;
  owner: string | null;
  waiting_on: string | null;
  category: string | null;
  labels: string;
  due: string | null;
  created_at: string;
  last_active: string;
}

export class Store extends SqliteStore {
  private static readonly _MIGRATIONS = [
    `
      CREATE TABLE items (
        id TEXT PRIMARY KEY,
        quest_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT,
        url TEXT,
        agent TEXT,
        session TEXT,
        cwd TEXT,
        created_at TEXT NOT NULL,
        pinned INTEGER NOT NULL DEFAULT 0,
        state TEXT
      ) STRICT;
      CREATE INDEX items_created ON items (created_at);
      CREATE INDEX items_quest ON items (quest_id, created_at);
      CREATE TABLE todos (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        status TEXT NOT NULL,
        owner TEXT,
        waiting_on TEXT,
        agent TEXT,
        session TEXT,
        cwd TEXT,
        created_at TEXT NOT NULL,
        last_active TEXT NOT NULL
      ) STRICT;
    `,
    `
      ALTER TABLE todos ADD COLUMN category TEXT;
      ALTER TABLE todos ADD COLUMN labels TEXT NOT NULL DEFAULT '[]';
      ALTER TABLE todos ADD COLUMN due TEXT;
    `,
  ];

  constructor(file: string) {
    super(file, Store._MIGRATIONS);
  }

  addItem(input: NewItem, now: Date = new Date()): Item {
    const row: ItemRow = {
      id: Store._id('i'),
      quest_id: QuestName.of(input),
      kind: input.kind,
      title: input.title,
      body: input.body ?? null,
      url: input.url ?? null,
      ...Store._sourceRow(input.context),
      created_at: now.toISOString(),
      pinned: input.pinned ? 1 : 0,
      state: input.kind === 'ask' ? 'open' : null,
    };
    this._db.prepare(`
      INSERT INTO items (id, quest_id, kind, title, body, url, agent, session, cwd, created_at, pinned, state)
      VALUES (:id, :quest_id, :kind, :title, :body, :url, :agent, :session, :cwd, :created_at, :pinned, :state)
    `).run({ ...row });
    return Store._item(row);
  }

  listItems(filter: ItemFilter = {}): Item[] {
    const { quest, kind, q, limit } = Schemas.ITEM_FILTER.parse(filter);
    const rows = this._db.prepare(`
      SELECT * FROM items
      WHERE (:quest IS NULL OR quest_id = :quest)
        AND (:kind IS NULL OR kind = :kind)
        AND (:q IS NULL OR instr(lower(title || ' ' || coalesce(body, '')), lower(:q)) > 0)
      ORDER BY created_at DESC, rowid DESC
      LIMIT :limit
    `).all({
      quest: quest === undefined ? null : QuestName.slug(quest),
      kind: kind ?? null,
      q: q ?? null,
      limit,
    });
    return (rows as unknown as ItemRow[]).map(Store._item);
  }

  listQuests(): QuestSummary[] {
    const rows = this._db.prepare(`
      SELECT quest_id AS id, count(*) AS items, max(created_at) AS lastActivity
      FROM items
      GROUP BY quest_id
      ORDER BY lastActivity DESC
    `).all();
    return rows.map((row): QuestSummary => ({ ...row } as unknown as QuestSummary));
  }

  addTodo(input: NewTodo, now: Date = new Date()): Todo {
    const row: TodoRow = {
      id: Store._id('t'),
      title: input.title,
      status: input.status ?? 'pending',
      owner: input.owner ?? null,
      waiting_on: input.waitingOn ?? null,
      category: input.category ?? null,
      labels: JSON.stringify(input.labels ?? []),
      due: input.due ?? null,
      ...Store._sourceRow(input.context),
      created_at: now.toISOString(),
      last_active: now.toISOString(),
    };
    this._db.prepare(`
      INSERT INTO todos (id, title, status, owner, waiting_on, category, labels, due, agent, session, cwd, created_at, last_active)
      VALUES (:id, :title, :status, :owner, :waiting_on, :category, :labels, :due, :agent, :session, :cwd, :created_at, :last_active)
    `).run({ ...row });
    return Store._todo(row);
  }

  updateTodo(id: string, patch: TodoPatch, now: Date = new Date()): Todo | undefined {
    return this._transaction((): Todo | undefined => {
      const row = this._db.prepare('SELECT * FROM todos WHERE id = ?').get(id) as unknown as TodoRow | undefined;
      if (!row) {
        return undefined;
      }
      const next: TodoRow = {
        ...row,
        title: patch.title ?? row.title,
        status: patch.status ?? row.status,
        owner: patch.owner === undefined ? row.owner : patch.owner,
        waiting_on: patch.waitingOn === undefined ? row.waiting_on : patch.waitingOn,
        category: patch.category === undefined ? row.category : patch.category,
        labels: patch.labels === undefined ? row.labels : JSON.stringify(patch.labels),
        due: patch.due === undefined ? row.due : patch.due,
        last_active: now.toISOString(),
      };
      this._db.prepare(`
        UPDATE todos
        SET title = ?, status = ?, owner = ?, waiting_on = ?, category = ?, labels = ?, due = ?, last_active = ?
        WHERE id = ?
      `).run(next.title, next.status, next.owner, next.waiting_on, next.category, next.labels, next.due, next.last_active, id);
      return Store._todo(next);
    });
  }

  listTodos(filter: TodoFilter = {}): Todo[] {
    const { status, limit } = Schemas.TODO_FILTER.parse(filter);
    const rows = this._db.prepare(`
      SELECT * FROM todos
      WHERE (:status IS NULL OR status = :status)
      ORDER BY status = 'done', last_active DESC, rowid DESC
      LIMIT :limit
    `).all({ status: status ?? null, limit });
    return (rows as unknown as TodoRow[]).map(Store._todo);
  }

  private static _id(prefix: string): string {
    return `${prefix}-${randomBytes(6).toString('hex')}`;
  }

  private static _sourceRow(context: AgentContext | undefined): SourceRow {
    return {
      agent: context?.agent ?? null,
      session: context?.sessionId ?? null,
      cwd: context?.cwd || null,
    };
  }

  private static _source(row: SourceRow): ItemSource {
    return {
      ...(row.agent !== null && { agent: row.agent }),
      ...(row.session !== null && { session: row.session }),
      ...(row.cwd !== null && { cwd: row.cwd }),
    };
  }

  private static _item(row: ItemRow): Item {
    return {
      id: row.id,
      questId: row.quest_id,
      kind: row.kind,
      title: row.title,
      ...(row.body !== null && { body: row.body }),
      ...(row.url !== null && { url: row.url }),
      source: Store._source(row),
      createdAt: row.created_at,
      pinned: row.pinned === 1,
      ...(row.state !== null && { state: row.state }),
    };
  }

  private static _todo(row: TodoRow): Todo {
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      ...(row.owner !== null && { owner: row.owner }),
      ...(row.waiting_on !== null && { waitingOn: row.waiting_on }),
      ...(row.category !== null && { category: row.category }),
      labels: JSON.parse(row.labels) as string[],
      ...(row.due !== null && { due: row.due }),
      source: Store._source(row),
      createdAt: row.created_at,
      lastActive: row.last_active,
    };
  }
}
