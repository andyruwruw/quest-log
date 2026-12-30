import { SqliteStore } from '@quest-log/core';

export interface ClientRow {
  id: string;
  redirect_uris: string;
  created_at: number;
}

export interface RequestRow {
  hash: string;
  client_id: string;
  redirect_uri: string;
  challenge: string;
  state: string | null;
  attempts: number;
  expires_at: number;
}

export interface CodeRow {
  hash: string;
  client_id: string;
  redirect_uri: string;
  challenge: string;
  expires_at: number;
}

export interface GrantRow {
  id: string;
  client_id: string;
  created_at: number;
  last_used_at: number;
}

export type TokenKind = 'access' | 'refresh';

export interface TokenRow {
  hash: string;
  grant_id: string;
  client_id: string;
  kind: TokenKind;
  expires_at: number;
  used_at: number | null;
}

export class AuthStore extends SqliteStore {
  private static readonly _MIGRATIONS = [
    `
      CREATE TABLE clients (
        id TEXT PRIMARY KEY,
        redirect_uris TEXT NOT NULL,
        created_at INTEGER NOT NULL
      ) STRICT;
      CREATE TABLE approvals (
        hash TEXT PRIMARY KEY,
        expires_at INTEGER NOT NULL
      ) STRICT;
      CREATE TABLE requests (
        hash TEXT PRIMARY KEY,
        client_id TEXT NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
        redirect_uri TEXT NOT NULL,
        challenge TEXT NOT NULL,
        state TEXT,
        attempts INTEGER NOT NULL DEFAULT 0,
        expires_at INTEGER NOT NULL
      ) STRICT;
      CREATE TABLE codes (
        hash TEXT PRIMARY KEY,
        client_id TEXT NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
        redirect_uri TEXT NOT NULL,
        challenge TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      ) STRICT;
      CREATE TABLE grants (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL,
        last_used_at INTEGER NOT NULL
      ) STRICT;
      CREATE TABLE tokens (
        hash TEXT PRIMARY KEY,
        grant_id TEXT NOT NULL REFERENCES grants (id) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        used_at INTEGER
      ) STRICT;
      CREATE INDEX tokens_grant ON tokens (grant_id);
    `,
  ];

  constructor(file: string) {
    super(file, AuthStore._MIGRATIONS);
  }

  transaction<T>(fn: () => T): T {
    return this._transaction(fn);
  }

  sweep(now: number): void {
    for (const table of ['approvals', 'requests', 'codes', 'tokens']) {
      this._db.prepare(`DELETE FROM ${table} WHERE expires_at <= ?`).run(now);
    }
    this._db.exec('DELETE FROM grants WHERE id NOT IN (SELECT grant_id FROM tokens)');
  }

  firstClient(): ClientRow | undefined {
    return this._db.prepare('SELECT * FROM clients ORDER BY created_at LIMIT 1').get() as unknown as ClientRow | undefined;
  }

  client(id: string): ClientRow | undefined {
    return this._db.prepare('SELECT * FROM clients WHERE id = ?').get(id) as unknown as ClientRow | undefined;
  }

  addClient(row: ClientRow): void {
    this._db.prepare('INSERT INTO clients (id, redirect_uris, created_at) VALUES (?, ?, ?)')
      .run(row.id, row.redirect_uris, row.created_at);
  }

  setApproval(hash: string, expiresAt: number): void {
    this._db.exec('DELETE FROM approvals');
    this._db.prepare('INSERT INTO approvals (hash, expires_at) VALUES (?, ?)').run(hash, expiresAt);
  }

  takeApproval(hash: string, now: number): boolean {
    return this._db.prepare('DELETE FROM approvals WHERE hash = ? AND expires_at > ?').run(hash, now).changes === 1;
  }

  addRequest(row: Omit<RequestRow, 'attempts'>): void {
    this._db.prepare('INSERT INTO requests (hash, client_id, redirect_uri, challenge, state, expires_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(row.hash, row.client_id, row.redirect_uri, row.challenge, row.state, row.expires_at);
  }

  request(hash: string, now: number): RequestRow | undefined {
    return this._db.prepare('SELECT * FROM requests WHERE hash = ? AND expires_at > ?').get(hash, now) as unknown as RequestRow | undefined;
  }

  countAttempt(hash: string): void {
    this._db.prepare('UPDATE requests SET attempts = attempts + 1 WHERE hash = ?').run(hash);
  }

  removeRequest(hash: string): void {
    this._db.prepare('DELETE FROM requests WHERE hash = ?').run(hash);
  }

  addCode(row: CodeRow): void {
    this._db.prepare('INSERT INTO codes (hash, client_id, redirect_uri, challenge, expires_at) VALUES (?, ?, ?, ?, ?)')
      .run(row.hash, row.client_id, row.redirect_uri, row.challenge, row.expires_at);
  }

  takeCode(hash: string): CodeRow | undefined {
    return this._db.prepare('DELETE FROM codes WHERE hash = ? RETURNING *').get(hash) as unknown as CodeRow | undefined;
  }

  addGrant(row: GrantRow): void {
    this._db.prepare('INSERT INTO grants (id, client_id, created_at, last_used_at) VALUES (?, ?, ?, ?)')
      .run(row.id, row.client_id, row.created_at, row.last_used_at);
  }

  grants(): GrantRow[] {
    return this._db.prepare('SELECT * FROM grants ORDER BY created_at').all() as unknown as GrantRow[];
  }

  touchGrant(id: string, now: number, olderThan: number): void {
    this._db.prepare('UPDATE grants SET last_used_at = ? WHERE id = ? AND last_used_at < ?').run(now, id, olderThan);
  }

  removeGrant(id: string): boolean {
    return this._db.prepare('DELETE FROM grants WHERE id = ?').run(id).changes === 1;
  }

  addToken(row: Omit<TokenRow, 'client_id' | 'used_at'>): void {
    this._db.prepare('INSERT INTO tokens (hash, grant_id, kind, expires_at) VALUES (?, ?, ?, ?)')
      .run(row.hash, row.grant_id, row.kind, row.expires_at);
  }

  token(hash: string, kind: TokenKind, now: number): TokenRow | undefined {
    return this._db.prepare(`
      SELECT tokens.*, grants.client_id FROM tokens JOIN grants ON grants.id = tokens.grant_id
      WHERE tokens.hash = ? AND tokens.kind = ? AND tokens.expires_at > ?
    `).get(hash, kind, now) as unknown as TokenRow | undefined;
  }

  markUsed(hash: string, now: number): void {
    this._db.prepare('UPDATE tokens SET used_at = ? WHERE hash = ? AND used_at IS NULL').run(now, hash);
  }
}
