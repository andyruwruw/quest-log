import { readFile } from 'node:fs/promises';

import type {
  Page,
  Route,
} from '@playwright/test';

/**
 * Answers `/api/**` from the demo fixtures, so tests need no server.
 */
export default class BoardMock {
  static async install(page: Page): Promise<void> {
    const items = await BoardMock._fixture('items') as unknown[];
    const { board } = await BoardMock._fixture('work') as { board: { status: string; lastActive: string }[] };
    // Same order as Store.listTodos: unfinished first, then most recently active.
    const todos = board
      .map((todo) => ({ ...todo, source: {}, createdAt: todo.lastActive }))
      .sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || b.lastActive.localeCompare(a.lastActive));

    await page.route('**/api/health', (route: Route) => route.fulfill({ json: { ok: true, version: '0.1.0' } }));
    await page.route('**/api/items*', (route: Route) => route.fulfill({ json: items }));
    await page.route('**/api/todos*', (route: Route) => route.fulfill({ json: todos }));
    await page.route('**/api/events', (route: Route) => route.fulfill({
      contentType: 'text/event-stream',
      body: 'retry: 600000\n\n',
    }));
  }

  private static async _fixture(name: string): Promise<unknown> {
    return JSON.parse(await readFile(new URL(`../../../../plugins/demo/fixtures/${name}.json`, import.meta.url), 'utf8'));
  }
}
