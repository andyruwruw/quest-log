import { createServer } from 'node:http';

import { SDK_VERSION } from '@quest-log/sdk';
import { Schemas } from './schemas.js';

import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { z } from 'zod';
import type { Access, AuthGuard } from './auth-guard.js';
import type { EventBus, Topic } from './event-bus.js';
import type { StaticFiles } from './static-files.js';
import type { Store } from './store.js';

export interface ApiServerDeps {
  store: Store;
  guard: AuthGuard;
  bus: EventBus;
  web: StaticFiles;
}

interface Call {
  request: IncomingMessage;
  response: ServerResponse;
  url: URL;
  params: string[];
}

interface Route {
  method: string;
  path: RegExp;
  access: Access;
  handle: (call: Call) => Promise<void> | void;
}

class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class ApiServer {
  private static readonly _MAX_BODY_BYTES = 64 * 1024;

  private static readonly _HEARTBEAT_MS = 25_000;

  private static readonly _HEADERS = {
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  };

  private readonly _deps: ApiServerDeps;

  private readonly _server: Server;

  private readonly _routes: Route[] = [
    { method: 'GET', path: /^\/api\/health$/, access: 'open', handle: (call) => this._health(call) },
    { method: 'GET', path: /^\/api\/events$/, access: 'view', handle: (call) => this._events(call) },
    { method: 'GET', path: /^\/api\/items$/, access: 'view', handle: (call) => this._listItems(call) },
    { method: 'POST', path: /^\/api\/items$/, access: 'token', handle: (call) => this._addItem(call) },
    { method: 'GET', path: /^\/api\/quests$/, access: 'view', handle: (call) => this._listQuests(call) },
    { method: 'GET', path: /^\/api\/todos$/, access: 'view', handle: (call) => this._listTodos(call) },
    { method: 'POST', path: /^\/api\/todos$/, access: 'token', handle: (call) => this._addTodo(call) },
    { method: 'PATCH', path: /^\/api\/todos\/([\w-]+)$/, access: 'token', handle: (call) => this._updateTodo(call) },
  ];

  constructor(deps: ApiServerDeps) {
    this._deps = deps;
    this._server = createServer((request, response): void => {
      void this._handle(request, response);
    });
  }

  async listen(host: string, port: number): Promise<AddressInfo> {
    await new Promise<void>((resolve, reject): void => {
      this._server.once('error', reject);
      this._server.listen(port, host, resolve);
    });
    return this._server.address() as AddressInfo;
  }

  async close(): Promise<void> {
    const closed = new Promise<void>((resolve): void => {
      this._server.close((): void => resolve());
    });
    this._server.closeAllConnections();
    await closed;
  }

  private async _handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    try {
      if (!this._deps.guard.hostAllowed(request)) {
        throw new HttpError(421, 'Unknown host. Add it to allowedHosts in config.json if it is yours.');
      }
      const url = URL.parse(request.url ?? '/', 'http://localhost');
      if (!url) {
        throw new HttpError(400, 'Bad URL');
      }
      if (url.pathname.startsWith('/api/')) {
        await this._api(request, response, url);
      } else {
        await this._static(request, response, url);
      }
    } catch (error) {
      ApiServer._fail(response, error);
    }
  }

  private async _api(request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> {
    for (const route of this._routes) {
      const match = route.method === request.method ? route.path.exec(url.pathname) : null;
      if (match) {
        if (!this._deps.guard.permits(request, route.access)) {
          throw new HttpError(401, route.access === 'view'
            ? 'This device may not view the board. Send the token, or set lanViewers in the server config.'
            : 'The token is missing or wrong');
        }
        await route.handle({ request, response, url, params: match.slice(1) });
        return;
      }
    }
    throw new HttpError(404, 'Not found');
  }

  private async _static(request: IncomingMessage, response: ServerResponse, url: URL): Promise<void> {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      throw new HttpError(405, 'Method not allowed');
    }
    const file = await this._deps.web.find(url.pathname);
    if (!file) {
      throw new HttpError(404, 'Not found. If this is the board itself, run "npm run build" first.');
    }
    response.writeHead(200, {
      ...ApiServer._HEADERS,
      'Content-Type': file.type,
      'Content-Length': file.body.length,
      'Cache-Control': file.immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    response.end(request.method === 'HEAD' ? undefined : file.body);
  }

  private _health({ response }: Call): void {
    ApiServer._json(response, 200, { ok: true, version: SDK_VERSION });
  }

  private _events({ response }: Call): void {
    response.writeHead(200, {
      ...ApiServer._HEADERS,
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
    });
    response.write(': connected\n\n');
    const stop = this._deps.bus.subscribe((topic: Topic): void => {
      response.write(`event: ${topic}\ndata: {}\n\n`);
    });
    const heartbeat = setInterval((): void => {
      response.write(': heartbeat\n\n');
    }, ApiServer._HEARTBEAT_MS);
    response.on('close', (): void => {
      clearInterval(heartbeat);
      stop();
    });
  }

  private _listItems({ response, url }: Call): void {
    const filter = ApiServer._parse(Schemas.ITEM_FILTER, Object.fromEntries(url.searchParams));
    ApiServer._json(response, 200, this._deps.store.listItems(filter));
  }

  private async _addItem({ request, response }: Call): Promise<void> {
    const input = ApiServer._parse(Schemas.NEW_ITEM, await ApiServer._body(request));
    const item = this._deps.store.addItem(input);
    this._deps.bus.publish('items');
    ApiServer._json(response, 201, item);
  }

  private _listQuests({ response }: Call): void {
    ApiServer._json(response, 200, this._deps.store.listQuests());
  }

  private _listTodos({ response, url }: Call): void {
    const filter = ApiServer._parse(Schemas.TODO_FILTER, Object.fromEntries(url.searchParams));
    ApiServer._json(response, 200, this._deps.store.listTodos(filter));
  }

  private async _addTodo({ request, response }: Call): Promise<void> {
    const input = ApiServer._parse(Schemas.NEW_TODO, await ApiServer._body(request));
    const todo = this._deps.store.addTodo(input);
    this._deps.bus.publish('todos');
    ApiServer._json(response, 201, todo);
  }

  private async _updateTodo({ request, response, params }: Call): Promise<void> {
    const patch = ApiServer._parse(Schemas.TODO_PATCH, await ApiServer._body(request));
    const todo = this._deps.store.updateTodo(params[0] ?? '', patch);
    if (!todo) {
      throw new HttpError(404, 'No todo with that id');
    }
    this._deps.bus.publish('todos');
    ApiServer._json(response, 200, todo);
  }

  private static _parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
    const parsed = schema.safeParse(value);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue): string => (
        issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message
      ));
      throw new HttpError(400, issues.join('; '));
    }
    return parsed.data;
  }

  private static async _body(request: IncomingMessage): Promise<unknown> {
    if (!(request.headers['content-type'] ?? '').startsWith('application/json')) {
      throw new HttpError(415, 'Send JSON');
    }
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request as AsyncIterable<Buffer>) {
      size += chunk.length;
      if (size > ApiServer._MAX_BODY_BYTES) {
        throw new HttpError(413, 'The request is too large');
      }
      chunks.push(chunk);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      throw new HttpError(400, 'The body is not valid JSON');
    }
  }

  private static _json(response: ServerResponse, status: number, body: unknown): void {
    response.writeHead(status, {
      ...ApiServer._HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    response.end(JSON.stringify(body));
  }

  private static _fail(response: ServerResponse, error: unknown): void {
    if (response.headersSent) {
      response.destroy();
      return;
    }
    if (error instanceof HttpError) {
      ApiServer._json(response, error.status, { error: error.message });
      return;
    }
    process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
    ApiServer._json(response, 500, { error: 'Something went wrong in quest-log' });
  }
}
