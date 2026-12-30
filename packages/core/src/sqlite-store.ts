import { DatabaseSync } from 'node:sqlite';

export abstract class SqliteStore {
  protected readonly _db: DatabaseSync;

  constructor(file: string, migrations: readonly string[]) {
    this._db = new DatabaseSync(file);
    this._db.exec('PRAGMA busy_timeout = 5000');
    this._db.exec('PRAGMA journal_mode = WAL');
    this._db.exec('PRAGMA foreign_keys = ON');
    this._migrate(migrations);
  }

  close(): void {
    this._db.close();
  }

  protected _transaction<T>(fn: () => T): T {
    this._db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this._db.exec('COMMIT');
      return result;
    } catch (error) {
      this._db.exec('ROLLBACK');
      throw error;
    }
  }

  private _migrate(migrations: readonly string[]): void {
    this._transaction((): void => {
      const row = this._db.prepare('PRAGMA user_version').get() as { user_version: number };
      for (const sql of migrations.slice(row.user_version)) {
        this._db.exec(sql);
      }
      this._db.exec(`PRAGMA user_version = ${Math.max(row.user_version, migrations.length)}`);
    });
  }
}
