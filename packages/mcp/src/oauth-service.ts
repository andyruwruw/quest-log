import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';

import { OAuthError } from '@modelcontextprotocol/server';

import type { AuthInfo, OAuthTokenVerifier } from '@modelcontextprotocol/server';
import type { AuthStore, ClientRow, GrantRow, RequestRow } from './auth-store.js';

export interface TokenResponse {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  refresh_token: string;
  scope: string;
}

export class AuthorizeError extends Error {
  readonly redirect: string | undefined;

  constructor(message: string, redirect?: string) {
    super(message);
    this.redirect = redirect;
  }
}

export class OAuthService implements OAuthTokenVerifier {
  static readonly SCOPE = 'quests';

  static readonly CLAUDE_REDIRECTS = [
    'https://claude.ai/api/mcp/auth_callback',
    'https://claude.com/api/mcp/auth_callback',
  ];

  static readonly APPROVAL_TTL_MS = 10 * 60_000;

  static readonly REQUEST_TTL_MS = 10 * 60_000;

  static readonly CODE_TTL_MS = 60_000;

  static readonly ACCESS_TTL_MS = 60 * 60_000;

  static readonly REFRESH_TTL_MS = 30 * 24 * 60 * 60_000;

  static readonly REFRESH_GRACE_MS = 60_000;

  static readonly MAX_ATTEMPTS = 5;

  private static readonly _TOUCH_MS = 60_000;

  // No 0, 1, I, L or O, so a code read off a screen can't be mistyped.
  private static readonly _APPROVAL_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

  readonly issuer: string;

  readonly resource: URL;

  private readonly _store: AuthStore;

  private readonly _now: () => number;

  constructor(store: AuthStore, publicUrl: string, now: () => number = Date.now) {
    const url = new URL(publicUrl);
    const local = ['localhost', '127.0.0.1'].includes(url.hostname);
    if (url.protocol !== 'https:' && !local) {
      throw new Error('mcp.publicUrl must be https');
    }
    this.issuer = url.origin;
    this.resource = new URL('/mcp', url.origin);
    this._store = store;
    this._now = now;
  }

  client(): ClientRow {
    return this._store.transaction((): ClientRow => {
      const existing = this._store.firstClient();
      if (existing) {
        return existing;
      }
      const client: ClientRow = {
        id: `quest-log-${randomBytes(12).toString('base64url')}`,
        redirect_uris: JSON.stringify(OAuthService.CLAUDE_REDIRECTS),
        created_at: this._now(),
      };
      this._store.addClient(client);
      return client;
    });
  }

  createApprovalCode(): string {
    const letters = Array.from({ length: 12 }, (): string => (
      OAuthService._APPROVAL_ALPHABET[randomInt(OAuthService._APPROVAL_ALPHABET.length)] ?? ''
    )).join('');
    this._store.transaction((): void => {
      this._store.setApproval(OAuthService._hash(letters), this._now() + OAuthService.APPROVAL_TTL_MS);
    });
    return letters.replace(/(.{4})(?=.)/g, '$1-');
  }

  startRequest(query: URLSearchParams): { id: string; redirectOrigin: string } {
    const client = this._store.client(query.get('client_id') ?? '');
    if (!client) {
      throw new AuthorizeError('Unknown client ID. Run "quest-log-mcp connect" on the quest-log device to see the right one.');
    }
    const redirectUri = query.get('redirect_uri') ?? '';
    if (!(JSON.parse(client.redirect_uris) as string[]).includes(redirectUri)) {
      throw new AuthorizeError('That redirect address is not registered for this client.');
    }

    const state = query.get('state');
    const fail = (error: string, message: string): AuthorizeError => new AuthorizeError(
      message,
      this._redirect(redirectUri, { error, error_description: message, state }),
    );
    if (query.get('response_type') !== 'code') {
      throw fail('unsupported_response_type', 'Only the code response type is supported');
    }
    const challenge = query.get('code_challenge') ?? '';
    if (query.get('code_challenge_method') !== 'S256' || !/^[\w-]{43}$/.test(challenge)) {
      throw fail('invalid_request', 'An S256 code challenge is required');
    }
    if (!this._isResource(query.get('resource'))) {
      throw fail('invalid_target', 'Unknown resource');
    }

    const id = OAuthService._secret('ql_req_');
    this._store.sweep(this._now());
    this._store.addRequest({
      hash: OAuthService._hash(id),
      client_id: client.id,
      redirect_uri: redirectUri,
      challenge,
      state,
      expires_at: this._now() + OAuthService.REQUEST_TTL_MS,
    });
    return { id, redirectOrigin: new URL(redirectUri).origin };
  }

  findRequest(id: string): { redirectOrigin: string } | undefined {
    const row = this._store.request(OAuthService._hash(id), this._now());
    return row && { redirectOrigin: new URL(row.redirect_uri).origin };
  }

  deny(id: string): string | undefined {
    const hash = OAuthService._hash(id);
    const row = this._store.request(hash, this._now());
    if (!row) {
      return undefined;
    }
    this._store.removeRequest(hash);
    return this._redirect(row.redirect_uri, { error: 'access_denied', state: row.state });
  }

  approve(id: string, approvalCode: string): string | undefined {
    const hash = OAuthService._hash(id);
    return this._store.transaction((): string | undefined => {
      const row = this._store.request(hash, this._now());
      if (!row) {
        return undefined;
      }
      const letters = approvalCode.toUpperCase().replace(/[^0-9A-Z]/g, '');
      if (!this._store.takeApproval(OAuthService._hash(letters), this._now())) {
        this._countAttempt(row);
        return undefined;
      }
      this._store.removeRequest(hash);
      const code = OAuthService._secret('ql_code_');
      this._store.addCode({
        hash: OAuthService._hash(code),
        client_id: row.client_id,
        redirect_uri: row.redirect_uri,
        challenge: row.challenge,
        expires_at: this._now() + OAuthService.CODE_TTL_MS,
      });
      return this._redirect(row.redirect_uri, { code, state: row.state });
    });
  }

  exchange(form: URLSearchParams): TokenResponse {
    if (!this._isResource(form.get('resource'))) {
      throw new OAuthError('invalid_target', 'Unknown resource');
    }
    switch (form.get('grant_type')) {
      case 'authorization_code':
        return this._exchangeCode(form);
      case 'refresh_token':
        return this._refresh(form);
      default:
        throw new OAuthError('unsupported_grant_type', 'Use authorization_code or refresh_token');
    }
  }

  async verifyAccessToken(token: string): Promise<AuthInfo> {
    const row = this._store.token(OAuthService._hash(token), 'access', this._now());
    if (!row) {
      throw new OAuthError('invalid_token', 'The access token is invalid or expired');
    }
    this._store.touchGrant(row.grant_id, this._now(), this._now() - OAuthService._TOUCH_MS);
    return {
      token,
      clientId: row.client_id,
      scopes: [OAuthService.SCOPE],
      expiresAt: Math.floor(row.expires_at / 1000),
      resource: this.resource,
    };
  }

  grants(): GrantRow[] {
    this._store.sweep(this._now());
    return this._store.grants();
  }

  revoke(grantId: string): boolean {
    return this._store.removeGrant(grantId);
  }

  private _exchangeCode(form: URLSearchParams): TokenResponse {
    const verifier = form.get('code_verifier') ?? '';
    if (!/^[\w.~-]{43,128}$/.test(verifier)) {
      throw new OAuthError('invalid_request', 'A code verifier is required');
    }
    // Taken outside the transaction below, so a failed try still uses the code up.
    const row = this._store.takeCode(OAuthService._hash(form.get('code') ?? ''));
    const valid = row
      && row.expires_at > this._now()
      && row.client_id === form.get('client_id')
      && row.redirect_uri === form.get('redirect_uri')
      && row.challenge === createHash('sha256').update(verifier).digest('base64url');
    if (!valid) {
      throw new OAuthError('invalid_grant', 'The code is invalid or expired');
    }
    return this._store.transaction((): TokenResponse => {
      const grantId = randomUUID();
      this._store.addGrant({
        id: grantId,
        client_id: row.client_id,
        created_at: this._now(),
        last_used_at: this._now(),
      });
      return this._issue(grantId);
    });
  }

  private _refresh(form: URLSearchParams): TokenResponse {
    const hash = OAuthService._hash(form.get('refresh_token') ?? '');
    const tokens = this._store.transaction((): TokenResponse | undefined => {
      const row = this._store.token(hash, 'refresh', this._now());
      if (!row || row.client_id !== form.get('client_id')) {
        return undefined;
      }
      // A retry just after a lost response is normal; a later reuse means the token leaked.
      if (row.used_at !== null && this._now() - row.used_at > OAuthService.REFRESH_GRACE_MS) {
        this._store.removeGrant(row.grant_id);
        return undefined;
      }
      this._store.markUsed(hash, this._now());
      return this._issue(row.grant_id);
    });
    if (!tokens) {
      throw new OAuthError('invalid_grant', 'The refresh token is invalid or expired');
    }
    return tokens;
  }

  private _issue(grantId: string): TokenResponse {
    const access = OAuthService._secret('ql_at_');
    const refresh = OAuthService._secret('ql_rt_');
    this._store.addToken({
      hash: OAuthService._hash(access),
      grant_id: grantId,
      kind: 'access',
      expires_at: this._now() + OAuthService.ACCESS_TTL_MS,
    });
    this._store.addToken({
      hash: OAuthService._hash(refresh),
      grant_id: grantId,
      kind: 'refresh',
      expires_at: this._now() + OAuthService.REFRESH_TTL_MS,
    });
    return {
      access_token: access,
      token_type: 'Bearer',
      expires_in: OAuthService.ACCESS_TTL_MS / 1000,
      refresh_token: refresh,
      scope: OAuthService.SCOPE,
    };
  }

  private _countAttempt(row: RequestRow): void {
    if (row.attempts + 1 >= OAuthService.MAX_ATTEMPTS) {
      this._store.removeRequest(row.hash);
    } else {
      this._store.countAttempt(row.hash);
    }
  }

  private _isResource(value: string | null): boolean {
    return value === null || value.replace(/\/$/, '') === this.resource.href;
  }

  private _redirect(redirectUri: string, params: Record<string, string | null>): string {
    const url = new URL(redirectUri);
    for (const [key, value] of Object.entries({ ...params, iss: this.issuer })) {
      if (value !== null) {
        url.searchParams.set(key, value);
      }
    }
    return url.href;
  }

  private static _hash(secret: string): string {
    return createHash('sha256').update(secret).digest('hex');
  }

  private static _secret(prefix: string): string {
    return `${prefix}${randomBytes(32).toString('base64url')}`;
  }
}
