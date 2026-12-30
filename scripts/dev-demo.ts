import { spawn } from 'node:child_process';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Paths, Store } from '@quest-log/core';

import type { NewTodo } from '@quest-log/sdk';

interface MockTodo extends NewTodo {
  lastActive: string;
}

/**
 * Runs the app on a throwaway board filled with the demo todos, so mock data never mixes with the real one.
 */
export class DemoBoard {
  // The day the fixtures treat as today.
  private static readonly _FIXTURE_DAY = '2026-12-18';

  private readonly _root: string;

  private readonly _home: string;

  constructor(root: string) {
    this._root = root;
    this._home = path.join(root, '.demo');
  }

  async run(): Promise<void> {
    await rm(this._home, { recursive: true, force: true });
    await this._fill();
    spawn('npm run dev', {
      cwd: this._root,
      env: { ...process.env, QUEST_LOG_HOME: this._home },
      shell: true,
      stdio: 'inherit',
    });
  }

  private async _fill(): Promise<void> {
    const paths = Paths.resolve({ QUEST_LOG_HOME: this._home });
    await paths.ensure();
    const file = path.join(this._root, 'plugins', 'demo', 'fixtures', 'work.json');
    const { board } = JSON.parse(await readFile(file, 'utf8')) as { board: MockTodo[] };
    const store = new Store(paths.storeFile);
    for (const { title, status, owner, waitingOn, category, labels, due, lastActive } of board) {
      store.addTodo(
        { title, status, owner, waitingOn, category, labels, due: due && DemoBoard._shift(due).toISOString().slice(0, 10) },
        DemoBoard._shift(lastActive),
      );
    }
    store.close();
  }

  // Moves a fixture date so that it is as far from today as it was from the fixture day.
  private static _shift(date: string): Date {
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return new Date(Date.parse(date) + today - Date.parse(DemoBoard._FIXTURE_DAY));
  }
}

await new DemoBoard(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')).run();
