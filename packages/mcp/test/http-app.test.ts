import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { ApiServer, AuthGuard, EventBus, QuestClient, StaticFiles, Store } from '@quest-log/core';

import { AuthStore } from '../src/auth-store.js';
import { HttpApp } from '../src/http-app.js';
import { OAuthService } from '../src/oauth-service.js';
import { ToolServer } from '../src/tool-server.js';

interface ToolReply {
  result: {
    isError?: boolean;
    content: { text: string }[];
  };
}

const ORIGIN = 'https://quest.example.com';
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
const VERIFIER = 'v'.repeat(43);

describe('HttpApp', () => {
  let store: Store;
  let auth: AuthStore;
  let api: ApiServer;
  let oauth: OAuthService;
  let app: HttpApp;

  const form = (path: string, fields: Record<string, string>): Promise<Response> => app.fetch(new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    body: new URLSearchParams(fields),
  }));

  const authorizeUrl = (): string => `${ORIGIN}${HttpApp.AUTHORIZE_PATH}?${new URLSearchParams({
    response_type: 'code',
    client_id: oauth.client().id,
    redirect_uri: REDIRECT,
    code_challenge: createHash('sha256').update(VERIFIER).digest('base64url'),
    code_challenge_method: 'S256',
    state: 'abc',
    resource: `${ORIGIN}/mcp`,
  })}`;

  const openConsent = async (): Promise<string> => {
    const page = await (await app.fetch(new Request(authorizeUrl()))).text();
    return /name="request" value="([^"]+)"/.exec(page)?.[1] ?? '';
  };

  const leavingTo = async (response: Response): Promise<URL> => {
    const page = await response.text();
    return new URL((/;url=([^"]+)"/.exec(page)?.[1] ?? '').replaceAll('&amp;', '&'));
  };

  const connect = async (): Promise<string> => {
    const approved = await form(HttpApp.APPROVE_PATH, {
      request: await openConsent(),
      code: oauth.createApprovalCode(),
      decision: 'approve',
    });
    expect(approved.status).toBe(200);
    const tokens = await form(HttpApp.TOKEN_PATH, {
      grant_type: 'authorization_code',
      client_id: oauth.client().id,
      redirect_uri: REDIRECT,
      code: (await leavingTo(approved)).searchParams.get('code') ?? '',
      code_verifier: VERIFIER,
    });
    expect(tokens.headers.get('cache-control')).toBe('no-store');
    return ((await tokens.json()) as { access_token: string }).access_token;
  };

  const rpc = async (token: string, method: string, params: unknown = {}): Promise<unknown> => {
    const response = await app.fetch(new Request(`${ORIGIN}/mcp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }));
    const text = await response.text();
    return JSON.parse(text.startsWith('{') ? text : /^data: (\{.*)$/m.exec(text)?.[1] ?? 'null');
  };

  const call = async (token: string, name: string, args: unknown): Promise<ToolReply['result']> => (
    (await rpc(token, 'tools/call', { name, arguments: args })) as ToolReply
  ).result;

  beforeEach(async () => {
    store = new Store(':memory:');
    api = new ApiServer({
      store,
      guard: new AuthGuard('ql_test', { allowedHosts: [], lanViewers: false }),
      bus: new EventBus(),
      web: new StaticFiles(tmpdir()),
    });
    const { port } = await api.listen('127.0.0.1', 0);
    auth = new AuthStore(':memory:');
    oauth = new OAuthService(auth, ORIGIN);
    app = new HttpApp(oauth, new QuestClient(`http://127.0.0.1:${port}`, 'ql_test'));
  });

  afterEach(async () => {
    await api.close();
    store.close();
    auth.close();
  });

  it('points an unconnected client at the sign-in', async () => {
    const refused = await app.fetch(new Request(`${ORIGIN}/mcp`, { method: 'POST', body: '{}' }));
    expect(refused.status).toBe(401);
    const metadataUrl = /resource_metadata="([^"]+)"/.exec(refused.headers.get('www-authenticate') ?? '')?.[1] ?? '';
    const resource = await (await app.fetch(new Request(metadataUrl))).json() as Record<string, unknown>;
    expect(resource).toMatchObject({ resource: `${ORIGIN}/mcp`, authorization_servers: [ORIGIN] });
    const server = await (await app.fetch(new Request(`${ORIGIN}/.well-known/oauth-authorization-server`))).json();
    expect(server).toMatchObject({
      issuer: ORIGIN,
      token_endpoint: `${ORIGIN}/mcp-oauth/token`,
      code_challenge_methods_supported: ['S256'],
    });
  });

  it('refuses browsers, bad tokens and unknown paths', async () => {
    const token = await connect();
    const browser = await app.fetch(new Request(`${ORIGIN}/mcp`, {
      method: 'POST',
      headers: { origin: 'https://evil.example', authorization: `Bearer ${token}` },
    }));
    expect(browser.status).toBe(403);
    const wrong = await app.fetch(new Request(`${ORIGIN}/mcp`, { method: 'POST', headers: { authorization: 'Bearer ql_at_nope' } }));
    expect(wrong.status).toBe(401);
    expect((await app.fetch(new Request(`${ORIGIN}/api/items`))).status).toBe(404);
  });

  it('shows the consent page, locked down, and asks again on a wrong code', async () => {
    const page = await app.fetch(new Request(authorizeUrl()));
    expect(page.headers.get('content-security-policy')).toContain("form-action 'self';");
    expect(await page.text()).toContain('claude.ai');
    const wrong = await form(HttpApp.APPROVE_PATH, { request: await openConsent(), code: 'NOPE', decision: 'approve' });
    expect(wrong.status).toBe(400);
    expect(await wrong.text()).toContain('wrong or has expired');
    const denied = await form(HttpApp.APPROVE_PATH, { request: await openConsent(), decision: 'deny' });
    expect((await leavingTo(denied)).searchParams.get('error')).toBe('access_denied');
    const gone = await form(HttpApp.APPROVE_PATH, { request: '"><script>', decision: 'approve' });
    expect(await gone.text()).not.toContain('<script>');
  });

  it('lists every tool with a description and an object schema', async () => {
    const reply = await rpc(await connect(), 'tools/list') as { result: { tools: { name: string; description: string; inputSchema: { type: string } }[] } };
    expect(reply.result.tools.map((tool) => tool.name)).toEqual(ToolServer.TOOLS.map((tool) => tool.name));
    for (const tool of reply.result.tools) {
      expect(tool.description).not.toBe('');
      expect(tool.inputSchema.type).toBe('object');
    }
  });

  it('adds todos, feed items and asks', async () => {
    const token = await connect();
    const added = await call(token, 'add_todo', { title: 'Book the venue', owner: 'andrew', waiting_on: 'dates' });
    expect(added.content[0]?.text).toContain('pending: Book the venue | owner: andrew | waiting on: dates');
    const id = store.listTodos()[0]?.id;
    await call(token, 'update_todo', { id, status: 'done', waiting_on: null });
    expect(store.listTodos()[0]).toMatchObject({ status: 'done', owner: 'andrew', source: { agent: 'claude' } });
    expect(store.listTodos()[0]).not.toHaveProperty('waitingOn');
    const dated = await call(token, 'update_todo', { id, category: 'wedding', labels: ['venue', 'call'], due: '2027-01-15' });
    expect(dated.content[0]?.text).toContain('category: wedding | labels: venue, call | due: 2027-01-15');
    await call(token, 'update_todo', { id, labels: [], due: null });
    expect(store.listTodos()[0]).toMatchObject({ category: 'wedding', labels: [] });
    expect(store.listTodos()[0]).not.toHaveProperty('due');

    await call(token, 'add_item', { kind: 'link', title: 'Venue', url: 'https://example.com', project: 'Wedding' });
    await call(token, 'add_ask', { question: 'Friday or Saturday?' });
    expect(store.listItems().map((item) => [item.kind, item.questId])).toEqual([['ask', 'inbox'], ['link', 'wedding']]);
    expect((await call(token, 'list_items', { project: 'wedding' })).content[0]?.text).toContain('Venue | https://example.com | from claude');
    expect((await call(token, 'list_projects', {})).content[0]?.text).toContain('wedding: 1 items');
    expect((await call(token, 'list_todos', {})).content[0]?.text).toContain('Book the venue');
  });

  it('tells the agent what went wrong', async () => {
    const token = await connect();
    const noUrl = await call(token, 'add_item', { kind: 'link', title: 'Venue' });
    expect(noUrl).toMatchObject({ isError: true, content: [{ text: 'url: A link needs a url' }] });
    const missing = await call(token, 'update_todo', { id: 't-000000000000', status: 'done' });
    expect(missing).toMatchObject({ isError: true, content: [{ text: 'No todo with that id' }] });
    await api.close();
    const down = await call(token, 'list_todos', {});
    expect(down.isError).toBe(true);
    expect(down.content[0]?.text).toContain("Can't reach the quest-log server");
  });
});
