import {
  expect,
  test,
} from '@playwright/test';

import BoardMock from './board-mock';
import PAGE_IDS from './page-ids';

const FROZEN_TIME = new Date('2026-12-18T10:10:00Z');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FROZEN_TIME);
  await BoardMock.install(page);
});

test('redirects to the first page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/overview$/);
  await expect(page.getByTestId('nav-overview')).toHaveText('Overview');
});

test('nav buttons are 46px tall, 15px apart, with no dead space between', async ({ page }) => {
  await page.goto('/overview');
  const boxes = [];
  for (const id of PAGE_IDS) {
    const link = page.getByTestId(`nav-${id}`);
    await expect(link).toBeVisible();
    boxes.push(await link.boundingBox());
  }
  for (const [i, box] of boxes.entries()) {
    expect(box?.height).toBeCloseTo(46, 0);
    const above = boxes[i - 1];
    if (box && above) {
      expect(box.y - (above.y + above.height)).toBeCloseTo(15, 0);
    }
  }
  const [first, second] = boxes;
  const hit = await page.evaluate(
    ([x, y]: number[]) => [-7, 7].map((dy: number) => document.elementFromPoint(x ?? 0, (y ?? 0) + dy)?.closest('[data-nav]')?.getAttribute('data-testid')),
    [(first?.x ?? 0) + 20, ((first?.y ?? 0) + (first?.height ?? 0) + (second?.y ?? 0)) / 2],
  );
  expect(hit).toEqual(['nav-overview', 'nav-projects']);
});

test('first tap on a nav item selects it, second tap opens it', async ({ page }) => {
  await page.goto('/overview');
  const monitor = page.getByTestId('nav-monitor');
  await monitor.tap();
  await expect(monitor).toBeFocused();
  await expect(page).toHaveURL(/\/overview$/);
  await monitor.tap();
  await expect(page).toHaveURL(/\/monitor$/);
  await expect(page.getByTestId('monitor-row')).toHaveCount(6);
});

test('overview is a todo list, unfinished first, close to the top', async ({ page }) => {
  await page.goto('/overview');
  const todos = page.getByTestId('overview-todo');
  await expect(todos).toHaveCount(9);
  await expect(page.getByTestId('open-count')).toHaveText('7 open');
  await expect(page.getByTestId('health-badge')).toHaveCount(0);
  await expect(todos.last()).toContainText('Archive old dashboards');
  const heading = await page.getByRole('heading', { name: 'Todos' }).boundingBox();
  expect(heading?.y ?? 99).toBeLessThan(30);
});

test('todos show their category, labels, status and deadline on both pages', async ({ page }) => {
  await page.goto('/overview');
  const line = page.getByTestId('overview-todo');
  await expect(line.filter({ hasText: 'Fix webhook retries' })).toHaveText('Fix webhook retries2 days latereviewer#billing  #bugBuild');
  await expect(line.filter({ hasText: 'Fix webhook retries' }).getByRole('img', { name: 'error' })).toBeVisible();
  await expect(line.filter({ hasText: 'Scaffold workspace' })).toContainText('Today');
  await expect(line.filter({ hasText: 'Glass shell' })).toContainText('Tomorrow');
  await expect(line.filter({ hasText: 'Measure strip GPU budget' })).toContainText('Jan 8, 2027');
  await expect(line.filter({ hasText: 'Split M2' })).toContainText('Dec 17, 2026');
  await expect(line.filter({ hasText: 'Confirm display scale' }).locator('time')).toHaveCount(0);
  await page.goto('/todos');
  await expect(page.getByTestId('todo-row').filter({ hasText: 'Fix webhook retries' })).toHaveText(/Build#billing {2}#bug.*2 days late/);
});

test('overview says so when there are no todos', async ({ page }) => {
  await page.route('**/api/todos*', (route) => route.fulfill({ json: [] }));
  await page.goto('/overview');
  await expect(page.getByTestId('empty-note')).toHaveText('No todos yet');
});

test('overview says so when the server is down', async ({ page }) => {
  await page.route('**/api/todos*', (route) => route.abort());
  await page.route('**/api/health', (route) => route.abort());
  await page.goto('/overview');
  await expect(page.getByTestId('empty-note')).toHaveText('can\'t reach the quest-log server');
  await expect(page.getByTestId('health-badge')).toHaveText('Server down');
});

test('a long todo list scrolls inside its panel', async ({ page }) => {
  await page.route('**/api/todos*', (route) => route.fulfill({
    json: Array.from({ length: 40 }, (_: unknown, i: number) => ({
      id: `t-${i}`,
      title: `Todo ${i} ${'with a very long title '.repeat(20)}`,
      status: 'pending',
      labels: [],
      source: {},
      createdAt: '2026-12-18T10:00:00Z',
      lastActive: '2026-12-18T10:00:00Z',
    })),
  }));
  await page.goto('/overview');
  await expect(page.getByTestId('overview-todo')).toHaveCount(40);
  const main = await page.evaluate(() => {
    const el = document.querySelector('main');
    return { tall: (el?.scrollHeight ?? 0) - (el?.clientHeight ?? 0), wide: (el?.scrollWidth ?? 0) - (el?.clientWidth ?? 0) };
  });
  expect(main).toEqual({ tall: 0, wide: 0 });
  const row = await page.getByTestId('overview-todo').first().boundingBox();
  expect((row?.x ?? 0) + (row?.width ?? 0)).toBeLessThan(2560);
  await page.getByTestId('overview-todo').last().scrollIntoViewIfNeeded();
  await expect(page.getByTestId('overview-todo').last()).toBeInViewport();
});

test('all text can be selected', async ({ page }) => {
  await page.goto('/overview');
  const select = await page.getByTestId('overview-todo').first().evaluate((el: Element) => getComputedStyle(el).userSelect);
  expect(select).not.toBe('none');
});

test('keyboard moves the cursor with WASD, arrows, Enter and Backspace', async ({ page }) => {
  await page.goto('/overview');
  await expect(page.getByTestId('nav-overview')).toBeFocused();
  await page.keyboard.press('s');
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByTestId('nav-projects')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page).toHaveURL(/\/sessions$/);
  await page.keyboard.press('w');
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByTestId('project-row')).toHaveCount(4);
  await page.keyboard.press('d');
  await expect(page.getByTestId('project-row').nth(0)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('project-row').nth(1)).toBeFocused();
  await page.keyboard.press('Backspace');
  await expect(page.getByTestId('nav-projects')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('project-row').nth(0)).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('nav-projects')).toBeFocused();
});

test('settings toggles a tab in one click, writes settings.json, and remembers', async ({ page }) => {
  await page.goto('/settings');
  const todos = page.locator('[data-setting="tabs.todos"]');
  await expect(todos.getByRole('switch')).toBeChecked();
  await todos.getByRole('switch').click();
  await expect(todos.getByRole('switch')).not.toBeChecked();
  await expect(todos).toBeFocused();
  await expect(page.getByTestId('nav-todos')).toHaveCount(0);
  await expect(page.getByTestId('settings-json')).toContainText('"tabs.todos": false');
  await page.reload();
  await expect(page.getByTestId('nav-todos')).toHaveCount(0);
  await page.goto('/todos');
  await expect(page).toHaveURL(/\/overview$/);
  await page.goto('/settings');
  await todos.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByTestId('nav-todos')).toBeVisible();
  await expect(todos.getByRole('button', { name: 'Reset' })).toHaveCount(0);
  await expect(page.getByTestId('settings-json')).toHaveText('{}');
});

test('clicking a setting row selects it, then opens it, and Delete resets it', async ({ page }) => {
  await page.goto('/settings');
  const todos = page.locator('[data-setting="tabs.todos"]');
  const label = todos.getByText('Todos', { exact: true });
  await label.click();
  await expect(todos).toBeFocused();
  await expect(todos.getByRole('switch')).toBeChecked();
  await label.click();
  await expect(todos.getByRole('switch')).not.toBeChecked();
  await page.keyboard.press('Delete');
  await expect(todos.getByRole('switch')).toBeChecked();
});

test('settings search filters, and the keyboard edits values', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByTestId('setting').first()).toBeVisible();
  const search = page.getByTestId('settings-search').getByRole('textbox');
  await page.keyboard.press('/');
  await expect(search).toBeFocused();
  await page.keyboard.type('monthly');
  await expect(page.getByTestId('setting')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  const amount = page.locator('[data-setting="usage.limit.amount"]');
  await expect(amount).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(amount.getByRole('spinbutton')).toBeFocused();
  await amount.getByRole('spinbutton').fill('2000');
  await page.keyboard.press('Enter');
  await expect(amount).toBeFocused();
  await expect(page.getByTestId('settings-json')).toContainText('"usage.limit.amount": 2000');
  await page.keyboard.press('Enter');
  await amount.getByRole('spinbutton').fill('5');
  await page.keyboard.press('Escape');
  await expect(amount).toBeFocused();
  await expect(amount.getByRole('spinbutton')).toHaveValue('2000');
  await page.keyboard.press('w');
  await expect(search).toBeFocused();
  await expect(page.getByTestId('clock')).toContainText('10:10 AM');
  await expect(page.getByTestId('clock')).toContainText('Dec 18, 2026');
  await search.fill('clock');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-setting="appearance.clock"]').getByRole('radio', { name: '24h' })).toBeChecked();
  await expect(page.getByTestId('settings-json')).toContainText('"appearance.clock": "24h"');
  await expect(page.getByTestId('clock')).not.toContainText('AM');
});

test('fader theme tokens and bundled fonts load', async ({ page }) => {
  await page.goto('/overview');
  const body = await page.evaluate(() => {
    const style = getComputedStyle(document.body);
    return { background: style.backgroundColor, font: style.fontFamily, size: getComputedStyle(document.documentElement).fontSize };
  });
  expect(body.background).toBe('rgb(35, 35, 35)');
  expect(body.font).toContain('Inter Tight Variable');
  expect(body.size).toBe('20px');
  await expect.poll(() => page.evaluate(() => [...document.fonts].filter((f: FontFace) => f.status === 'loaded').map((f: FontFace) => f.family.replaceAll('"', '')))).toEqual(expect.arrayContaining(['Inter Tight Variable', 'Rethink Sans Variable']));
});

test('every page fits the strip without scrolling', async ({ page }) => {
  for (const path of [...PAGE_IDS, 'usage/workspaces', 'usage/info', 'usage/settings']) {
    await page.goto(`/${path}`);
    await page.waitForLoadState('networkidle');
    const over = await page.evaluate(() => {
      const el = document.querySelector('main');
      return [(el?.scrollHeight ?? 0) - (el?.clientHeight ?? 0), (el?.scrollWidth ?? 0) - (el?.clientWidth ?? 0)];
    });
    expect(over, path).toEqual([0, 0]);
  }
});

for (const id of PAGE_IDS) {
  test(`screenshot: ${id}`, async ({ page }) => {
    await page.goto(`/${id}`);
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveScreenshot(`${id}.png`, {
      mask: [page.getByTestId('clock')],
    });
  });
}

test('usage tabs switch with left and right, and periods light the newest days', async ({ page }) => {
  await page.goto('/usage');
  await expect(page).toHaveURL(/\/usage\/overview$/);
  await expect(page.getByTestId('limit-text')).toHaveText('$412.30 of $1,500.00 (27%)');
  await expect(page.getByTestId('period-7d')).toContainText('/7 active');
  await page.getByTestId('nav-usage').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('tab-overview')).toBeFocused();
  await page.keyboard.press('d');
  await expect(page).toHaveURL(/\/usage\/workspaces$/);
  await expect(page.getByTestId('tab-workspaces')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('nav-usage')).toBeFocused();
});

test('hovering a period bar shows its date and cost', async ({ page }) => {
  await page.goto('/usage/overview');
  const chart = page.getByTestId('period-7d-chart');
  const box = await chart.boundingBox();
  await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) - 2, (box?.y ?? 0) + 40);
  await expect(page.getByTestId('chart-tip')).toHaveText(/^\$[\d,.]+ on [A-Z][a-z]{2} \d{1,2}, \d{4}$/);
  await page.mouse.move(0, 0);
  await expect(page.getByTestId('chart-tip')).toHaveCount(0);
});

test('rows highlight on hover', async ({ page }) => {
  await page.goto('/overview');
  const row = page.getByTestId('overview-todo').first();
  const before = await row.evaluate((el: Element) => getComputedStyle(el).backgroundColor);
  await row.hover();
  await expect.poll(() => row.evaluate((el: Element) => getComputedStyle(el).backgroundColor)).not.toBe(before);
});
