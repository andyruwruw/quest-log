import os from 'node:os';

import {
  describe,
  expect,
  it,
} from 'vitest';

import { AuthGuard } from '../src/auth-guard.js';

import type { IncomingMessage } from 'node:http';

const TOKEN = 'ql_test';

const request = (headers: Record<string, string>, remoteAddress = '192.168.1.20'): IncomingMessage => ({
  headers,
  socket: { remoteAddress, localAddress: '::ffff:192.168.1.5' },
} as unknown as IncomingMessage);

describe('AuthGuard', () => {
  const guard = new AuthGuard(TOKEN, { allowedHosts: ['Board.home'], lanViewers: false });

  it.each([
    ['localhost:47823', true],
    ['127.0.0.1:47823', true],
    ['192.168.1.5:47823', true],
    ['board.home', true],
    [`${os.hostname()}:47823`, true],
    ['192.168.1.99:47823', false],
    ['evil.example', false],
    ['quest.example.com', false],
    ['localhost.evil.example', false],
    ['', false],
  ])('host %s allowed: %s', (host, allowed) => {
    expect(guard.hostAllowed(request({ host }))).toBe(allowed);
  });

  it('lets only the token write', () => {
    expect(guard.permits(request({ authorization: `Bearer ${TOKEN}` }), 'token')).toBe(true);
    expect(guard.permits(request({ authorization: 'Bearer nope' }), 'token')).toBe(false);
    expect(guard.permits(request({ authorization: TOKEN }), 'token')).toBe(false);
    expect(guard.permits(request({}, '127.0.0.1'), 'token')).toBe(false);
  });

  it('lets this device view, and other devices only with the token or lanViewers', () => {
    const open = new AuthGuard(TOKEN, { allowedHosts: [], lanViewers: true });
    expect(guard.permits(request({}, '127.0.0.1'), 'view')).toBe(true);
    expect(guard.permits(request({}, '::ffff:127.0.0.1'), 'view')).toBe(true);
    expect(guard.permits(request({}, '::1'), 'view')).toBe(true);
    expect(guard.permits(request({}), 'view')).toBe(false);
    expect(guard.permits(request({ authorization: `Bearer ${TOKEN}` }), 'view')).toBe(true);
    expect(open.permits(request({}), 'view')).toBe(true);
    expect(open.permits(request({}), 'token')).toBe(false);
  });

  it('refuses a view from another site or with a wrong token', () => {
    expect(guard.permits(request({ 'sec-fetch-site': 'cross-site' }, '127.0.0.1'), 'view')).toBe(false);
    expect(guard.permits(request({ authorization: 'Bearer nope' }, '127.0.0.1'), 'view')).toBe(false);
  });
});
