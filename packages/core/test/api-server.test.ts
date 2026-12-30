import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { get } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { ApiServer } from '../src/api-server.js';
import { AuthGuard } from '../src/auth-guard.js';
import { EventBus } from '../src/event-bus.js';
import { QuestClient } from '../src/quest-client.js';
import { StaticFiles } from '../src/static-files.js';
import { Store } from '../src/store.js';

const TOKEN = 'ql_test';

describe('ApiServer', () => {
  let dir: string;
  let store: Store;
  let server: ApiServer;
  let base: string;
  let client: QuestClient;

  const post = (route: string, body: string, headers: Record<string, string> = {}): Promise<Response> => fetch(`${base}${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}`, ...headers },
    body,
  });

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'ql-api-'));
    await mkdir(path.join(dir, 'web', 'assets'), { recursive: true });
    await writeFile(path.join(dir, 'web', 'index.html'), '<p>board</p>');
    await writeFile(path.join(dir, 'web', 'assets', 'app.js'), 'run()');
    await writeFile(path.join(dir, 'secret.txt'), 'secret');
    store = new Store(path.join(dir, 'test.sqlite'));
    server = new ApiServer({
      store,
      guard: new AuthGuard(TOKEN, { allowedHosts: [], lanViewers: false }),
      bus: new EventBus(),
      web: new StaticFiles(path.join(dir, 'web')),
    });
    const { port } = await server.listen('127.0.0.1', 0);
    base = `http://127.0.0.1:${port}`;
    client = new QuestClient(base, TOKEN);
  });

  afterEach(async () => {
    await server.close();
    store.close();
    await rm(dir, { recursive: true, force: true });
  });

  it('adds and lists through the client', async () => {
    const item = await client.addItem({ kind: 'link', title: '  PR   482\n', url: 'https://example.com/482', quest: 'billing' });
    expect(item).toMatchObject({ title: 'PR 482', questId: 'billing' });
    expect(await client.listItems({ kind: 'link' })).toEqual([item]);
    expect(await client.listQuests()).toMatchObject([{ id: 'billing', items: 1 }]);
    const todo = await client.addTodo({ title: 'Review it' });
    expect(await client.updateTodo(todo.id, { status: 'done' })).toMatchObject({ status: 'done' });
    expect(await client.listTodos({ status: 'done' })).toHaveLength(1);
  });

  it('refuses writes without the token, from any device', async () => {
    const response = await post('/api/items', '{"kind":"note","title":"x"}', { authorization: '' });
    expect(response.status).toBe(401);
    await expect(new QuestClient(base, 'wrong').listItems()).rejects.toMatchObject({ failure: 'auth' });
    expect(store.listItems()).toEqual([]);
  });

  it.each([
    ['{"kind":"note"}', 400],
    ['{"kind":"note","title":" "}', 400],
    ['{"kind":"panel","title":"x"}', 400],
    ['{"kind":"link","title":"x"}', 400],
    ['{"kind":"link","title":"x","url":"javascript:alert(1)"}', 400],
    ['{"kind":"note","title":"x","extra":1}', 400],
    ['not json', 400],
    [JSON.stringify({ kind: 'note', title: 'x', body: 'x'.repeat(70_000) }), 413],
  ])('refuses the body %.60s', async (body, status) => {
    expect((await post('/api/items', body)).status).toBe(status);
  });

  it('tidies labels and refuses bad todo fields', async () => {
    const todo = await client.addTodo({ title: 'x', category: ' home ', labels: [' ui ', 'ui', 'api'], due: '2028-02-29' });
    expect(todo).toMatchObject({ category: 'home', labels: ['ui', 'api'], due: '2028-02-29' });
    for (const fields of [
      { due: '2027-02-29' },
      { due: '2027-01-15T10:00:00Z' },
      { due: 'friday' },
      { labels: [''] },
      { labels: ['x'.repeat(33)] },
      { labels: Array.from({ length: 9 }, (_, i) => `label-${i}`) },
      { category: '' },
    ]) {
      await expect(client.addTodo({ title: 'x', ...fields })).rejects.toMatchObject({ failure: 'rejected' });
      await expect(client.updateTodo(todo.id, fields)).rejects.toMatchObject({ failure: 'rejected' });
    }
    expect(await client.listTodos()).toEqual([todo]);
  });

  it('refuses form posts, unknown routes and unknown todos', async () => {
    expect((await post('/api/items', 'a=b', { 'content-type': 'text/plain' })).status).toBe(415);
    expect((await post('/api/nothing', '{}')).status).toBe(404);
    await expect(client.updateTodo('t-0', { status: 'done' })).rejects.toMatchObject({ failure: 'rejected', message: 'No todo with that id' });
    await expect(client.listItems({ limit: 9999 })).rejects.toMatchObject({ failure: 'rejected' });
  });

  it('refuses a foreign Host', async () => {
    const status = await new Promise<number | undefined>((resolve, reject) => {
      get(`${base}/api/items`, { headers: { host: 'evil.example' } }, (response) => {
        response.resume();
        resolve(response.statusCode);
      }).on('error', reject);
    });
    expect(status).toBe(421);
  });

  it('answers health without a credential and never sends CORS headers', async () => {
    const response = await fetch(`${base}/api/health`, { headers: { origin: 'https://evil.example' } });
    expect(await response.json()).toMatchObject({ ok: true });
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('streams a change when something is added', async () => {
    const response = await fetch(`${base}/api/events`);
    const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader();
    expect((await reader?.read())?.value).toContain('connected');
    await client.addTodo({ title: 'live' });
    expect((await reader?.read())?.value).toContain('event: todos');
    await reader?.cancel();
  });

  it('serves the web app and nothing outside it', async () => {
    expect(await (await fetch(`${base}/todos`)).text()).toBe('<p>board</p>');
    expect((await fetch(`${base}/assets/app.js`)).headers.get('cache-control')).toContain('immutable');
    expect((await fetch(`${base}/..%2fsecret.txt`)).status).toBe(404);
    expect((await fetch(`${base}/%2e%2e/secret.txt`)).status).toBe(404);
  });

  it('says so when the server is down', async () => {
    await expect(new QuestClient('http://127.0.0.1:1', TOKEN).listItems()).rejects.toMatchObject({ failure: 'unreachable' });
  });
});
