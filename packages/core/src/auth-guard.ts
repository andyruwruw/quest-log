import { createHash, timingSafeEqual } from 'node:crypto';
import os from 'node:os';

import type { IncomingMessage } from 'node:http';
import type { Config } from './config-file.js';

export type Access = 'open' | 'view' | 'token';

export class AuthGuard {
  private readonly _tokenHash: Buffer;

  private readonly _lanViewers: boolean;

  private readonly _names: Set<string>;

  constructor(token: string, config: Pick<Config, 'allowedHosts' | 'lanViewers'>) {
    const machine = os.hostname().toLowerCase();
    this._tokenHash = AuthGuard._hash(token);
    this._lanViewers = config.lanViewers;
    this._names = new Set([
      'localhost',
      '127.0.0.1',
      '[::1]',
      machine,
      `${machine.split('.')[0]}.local`,
      ...config.allowedHosts.map((name: string): string => name.toLowerCase()),
    ]);
  }

  // Refusing unknown names blocks DNS rebinding, and a tunnel pointed at this port by mistake.
  hostAllowed(request: IncomingMessage): boolean {
    const url = URL.parse(`http://${request.headers.host ?? ''}`);
    if (!url || !request.headers.host) {
      return false;
    }
    return this._names.has(url.hostname) || url.hostname === AuthGuard._address(request.socket.localAddress);
  }

  permits(request: IncomingMessage, access: Access): boolean {
    if (access === 'open' || this._hasToken(request)) {
      return true;
    }
    return access === 'view'
      && request.headers.authorization === undefined
      && request.headers['sec-fetch-site'] !== 'cross-site'
      && (this._lanViewers || AuthGuard._isLoopback(request.socket.remoteAddress));
  }

  private _hasToken(request: IncomingMessage): boolean {
    const header = request.headers.authorization;
    return header !== undefined
      && header.startsWith('Bearer ')
      && timingSafeEqual(AuthGuard._hash(header.slice(7).trim()), this._tokenHash);
  }

  private static _hash(value: string): Buffer {
    return createHash('sha256').update(value).digest();
  }

  private static _address(address: string | undefined): string {
    const plain = (address ?? '').replace(/^::ffff:/, '');
    return plain.includes(':') ? `[${plain}]` : plain;
  }

  private static _isLoopback(address: string | undefined): boolean {
    const plain = AuthGuard._address(address);
    return plain === '[::1]' || plain.startsWith('127.');
  }
}
