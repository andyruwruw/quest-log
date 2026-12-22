import {
  expect,
  test,
} from '@playwright/test';

import PAGE_IDS from './page-ids';

const FROZEN_TIME = new Date('2026-12-18T10:10:00Z');

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FROZEN_TIME);
});

test('redirects to the first page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/overview$/);
  await expect(page.getByTestId('nav-overview')).toHaveText('overview');
});

test('nav lists every page one line each', async ({ page }) => {
  await page.goto('/overview');
  for (const id of PAGE_IDS) {
    const link = page.getByTestId(`nav-${id}`);
    await expect(link).toBeVisible();
    const box = await link.boundingBox();
    expect(box?.height ?? 0).toBe(17);
  }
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

test('first click on a row selects it, second click opens it', async ({ page }) => {
  await page.addInitScript(() => {
    const opened: string[] = [];
    Object.assign(window, { opened });
    window.open = (url?: string | URL): null => {
      opened.push(String(url));
      return null;
    };
  });
  await page.goto('/overview');
  const link = page.getByTestId('overview-item').filter({ hasText: 'PR #482' });
  await link.click();
  await expect(link).toBeFocused();
  expect(await page.evaluate(() => (window as unknown as { opened: string[] }).opened)).toEqual([]);
  await link.click();
  expect(await page.evaluate(() => (window as unknown as { opened: string[] }).opened)).toEqual(['https://github.com/example/billing-api/pull/482']);
});

test('all text can be selected', async ({ page }) => {
  await page.goto('/overview');
  const select = await page.getByTestId('overview-item').first().evaluate((el: Element) => getComputedStyle(el).userSelect);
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

test('settings toggles a tab, writes settings.json, and remembers', async ({ page }) => {
  await page.goto('/settings');
  const todos = page.locator('[data-setting="tabs.todos"]');
  await expect(todos).toContainText('[x]');
  await todos.click();
  await todos.click();
  await expect(todos).toContainText('[ ]');
  await expect(todos).toContainText('●');
  await expect(page.getByTestId('nav-todos')).toHaveCount(0);
  await expect(page.getByTestId('settings-json')).toContainText('"tabs.todos": false');
  await page.reload();
  await expect(page.getByTestId('nav-todos')).toHaveCount(0);
  await page.goto('/todos');
  await expect(page).toHaveURL(/\/overview$/);
  await page.goto('/settings');
  await page.locator('[data-setting="tabs.todos"]').focus();
  await page.keyboard.press('Delete');
  await expect(page.getByTestId('nav-todos')).toBeVisible();
  await expect(page.getByTestId('settings-json')).toHaveText('{}');
});

test('settings search filters, and the keyboard edits values', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByTestId('setting').first()).toBeVisible();
  await page.keyboard.press('/');
  await expect(page.getByTestId('settings-search')).toBeFocused();
  await page.keyboard.type('font');
  await expect(page.getByTestId('setting')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  const font = page.locator('[data-setting="appearance.fontSize"]');
  await expect(font).toBeFocused();
  await page.keyboard.press('Enter');
  await page.getByTestId('setting-input').fill('20');
  await page.keyboard.press('Enter');
  await expect(font).toContainText('[ 20 ]');
  await expect(font).toBeFocused();
  expect(await page.evaluate(() => getComputedStyle(document.body).lineHeight)).toBe('26px');
  await page.keyboard.press('w');
  await expect(page.getByTestId('settings-search')).toBeFocused();
  await page.getByTestId('settings-search').fill('clock');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-setting="appearance.clock"]')).toContainText('12h');
  await expect(page.getByTestId('settings-json')).toContainText('"appearance.clock": "12h"');
});

test('frame lines join at the sidebar column', async ({ page }) => {
  await page.goto('/overview');
  const frame = await page.evaluate(() => {
    const left = (el: Element | undefined): number => Math.round(el?.getBoundingClientRect().left ?? -1);
    const [top, middle, bottom] = [...(document.querySelector('#root > div')?.children ?? [])];
    const topParts = [...(top?.children ?? [])];
    const bottomParts = [...(bottom?.firstElementChild?.children ?? [])];
    const rails = [...(middle?.children ?? [])].filter((el: Element) => el.textContent?.startsWith('│'));
    return {
      corners: [topParts[0]?.textContent, topParts.at(-1)?.textContent, bottomParts[0]?.textContent, bottom?.lastElementChild?.textContent?.trim()],
      junctions: [topParts[2]?.textContent?.[0], bottomParts[2]?.textContent?.[0]],
      junctionX: [left(topParts[2]), left(bottomParts[2])],
      rails: rails.map((el: Element) => left(el)),
    };
  });
  expect(frame.corners).toEqual(['┌', '┐', '└', '─┘']);
  expect(frame.junctions).toEqual(['┬', '┴']);
  expect(frame.junctionX).toEqual([2 + 11 * 8, 2 + 11 * 8]);
  expect(frame.rails.slice(0, 2)).toEqual([2, 2 + 11 * 8]);
});

test('overview pins asks to the top', async ({ page }) => {
  await page.goto('/overview');
  await expect(page.getByTestId('overview-item').first()).toContainText('ask');
});

test('tty theme tokens resolve', async ({ page }) => {
  await page.goto('/overview');
  const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(background).toBe('rgb(28, 28, 30)');
  const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(font).toContain('monospace');
});

test('text sits on the terminal cell grid', async ({ page }) => {
  await page.goto('/overview');
  const body = await page.evaluate(() => {
    const style = getComputedStyle(document.body);
    return { size: style.fontSize, line: style.lineHeight, family: style.fontFamily };
  });
  expect(body).toEqual({ size: '13px', line: '17px', family: '"JetBrains Mono", monospace' });
  await expect.poll(() => page.evaluate(() => document.fonts.check('13px "JetBrains Mono"'))).toBe(true);
  const row = await page.getByTestId('overview-item').first().boundingBox();
  expect(row?.height).toBe(17);
  const time = await page.getByTestId('overview-item').first().locator(':scope > span').first().boundingBox();
  expect(time?.width).toBe(40);
});

test('box-drawing and block glyphs are one cell wide', async ({ page }) => {
  await page.goto('/usage/info');
  await page.evaluate(() => document.fonts.ready);
  const widths = await page.evaluate(() => {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) {
      return [];
    }
    ctx.font = '13px "JetBrains Mono"';
    return ['a', '─', '│', '┼', '█', '▁', '▏', '▖', '▙', '▟'].map((c: string) => ctx.measureText(c.repeat(10)).width);
  });
  for (const w of widths) {
    expect(w).toBeCloseTo(widths[0] ?? 0, 1);
  }
  await expect(page.getByTestId('spark')).toHaveText(/^[▁▂▃▄▅▆▇█]{14}$/);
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
  await expect(page.getByTestId('limit-text')).toHaveText('$412.30/$1,500.00 (27%)');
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
  await expect(page.getByTestId('hover-tip')).toHaveText(/^ \d{2}-\d{2}-\d{2} {2}\$[\d,.]+ $/);
  await page.mouse.move(0, 0);
  await expect(page.getByTestId('hover-tip')).toHaveCount(0);
});

test('rows highlight on hover', async ({ page }) => {
  await page.goto('/overview');
  const row = page.getByTestId('overview-item').first();
  const before = await row.evaluate((el: Element) => getComputedStyle(el).backgroundColor);
  await row.hover();
  await expect.poll(() => row.evaluate((el: Element) => getComputedStyle(el).backgroundColor)).not.toBe(before);
});
