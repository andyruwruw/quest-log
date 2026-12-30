import { createHash } from 'node:crypto';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { AuthStore } from '../src/auth-store.js';
import { AuthorizeError, OAuthService } from '../src/oauth-service.js';

import type { TokenResponse } from '../src/oauth-service.js';

const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
const VERIFIER = 'v'.repeat(43);
const CHALLENGE = createHash('sha256').update(VERIFIER).digest('base64url');

describe('OAuthService', () => {
  let now: number;
  let store: AuthStore;
  let oauth: OAuthService;
  let clientId: string;

  const query = (changes: Record<string, string> = {}): URLSearchParams => new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: REDIRECT,
    code_challenge: CHALLENGE,
    code_challenge_method: 'S256',
    state: 'abc',
    ...changes,
  });

  const code = (): string => {
    const { id } = oauth.startRequest(query());
    const target = oauth.approve(id, oauth.createApprovalCode());
    return new URL(target ?? '').searchParams.get('code') ?? '';
  };

  const redeem = (value: string, changes: Record<string, string> = {}): TokenResponse => oauth.exchange(new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: clientId,
    redirect_uri: REDIRECT,
    code: value,
    code_verifier: VERIFIER,
    ...changes,
  }));

  const refresh = (token: string): TokenResponse => oauth.exchange(new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: clientId,
    refresh_token: token,
  }));

  beforeEach(() => {
    now = 1_000_000;
    store = new AuthStore(':memory:');
    oauth = new OAuthService(store, 'https://quest.example.com', () => now);
    clientId = oauth.client().id;
  });

  afterEach(() => {
    store.close();
  });

  it('needs https, except on this device', () => {
    expect(() => new OAuthService(store, 'http://quest.example.com')).toThrow(/https/);
    expect(new OAuthService(store, 'http://127.0.0.1:47825').resource.href).toBe('http://127.0.0.1:47825/mcp');
  });

  it('keeps one client ID', () => {
    expect(oauth.client().id).toBe(clientId);
  });

  it('connects: approve, exchange, call', async () => {
    const { id } = oauth.startRequest(query());
    const target = new URL(oauth.approve(id, oauth.createApprovalCode().toLowerCase().replaceAll('-', ' ')) ?? '');
    expect(target.origin + target.pathname).toBe(REDIRECT);
    expect(target.searchParams.get('state')).toBe('abc');
    expect(target.searchParams.get('iss')).toBe('https://quest.example.com');
    const tokens = redeem(target.searchParams.get('code') ?? '');
    await expect(oauth.verifyAccessToken(tokens.access_token)).resolves.toMatchObject({ clientId, scopes: ['quests'] });
  });

  it('never redirects for an unknown client or redirect address', () => {
    for (const changes of [{ client_id: 'other' }, { redirect_uri: 'https://evil.example/' }, { redirect_uri: `${REDIRECT}/x` }]) {
      expect(() => oauth.startRequest(query(changes))).toThrow(expect.objectContaining({ redirect: undefined }));
    }
  });

  it.each([
    [{ response_type: 'token' }, 'unsupported_response_type'],
    [{ code_challenge_method: 'plain' }, 'invalid_request'],
    [{ code_challenge: 'short' }, 'invalid_request'],
    [{ resource: 'https://other.example/mcp' }, 'invalid_target'],
  ])('sends %o back to the client as %s', (changes, error) => {
    let thrown: unknown;
    try {
      oauth.startRequest(query(changes));
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(AuthorizeError);
    expect(new URL((thrown as AuthorizeError).redirect ?? '').searchParams.get('error')).toBe(error);
  });

  it('takes an approval code once, for ten minutes, newest only', () => {
    const old = oauth.createApprovalCode();
    const fresh = oauth.createApprovalCode();
    const { id } = oauth.startRequest(query());
    expect(oauth.approve(id, old)).toBeUndefined();
    expect(oauth.approve(id, fresh)).toBeDefined();
    expect(oauth.approve(oauth.startRequest(query()).id, fresh)).toBeUndefined();

    const late = oauth.createApprovalCode();
    now += OAuthService.APPROVAL_TTL_MS;
    expect(oauth.approve(oauth.startRequest(query()).id, late)).toBeUndefined();
  });

  it('drops a request after five wrong codes', () => {
    const { id } = oauth.startRequest(query());
    for (let i = 0; i < OAuthService.MAX_ATTEMPTS; i++) {
      expect(oauth.findRequest(id)).toBeDefined();
      expect(oauth.approve(id, 'WRONG')).toBeUndefined();
    }
    expect(oauth.findRequest(id)).toBeUndefined();
    expect(oauth.approve(id, oauth.createApprovalCode())).toBeUndefined();
  });

  it('denies back to the client', () => {
    const { id } = oauth.startRequest(query());
    expect(oauth.deny(id)).toContain('error=access_denied');
    expect(oauth.deny(id)).toBeUndefined();
  });

  it('uses a code up, even on a failed try', () => {
    const first = code();
    expect(() => redeem(first, { code_verifier: 'w'.repeat(43) })).toThrow(/invalid or expired/);
    expect(() => redeem(first)).toThrow(/invalid or expired/);
    const second = code();
    redeem(second);
    expect(() => redeem(second)).toThrow(/invalid or expired/);
    const third = code();
    now += OAuthService.CODE_TTL_MS;
    expect(() => redeem(third)).toThrow(/invalid or expired/);
    expect(() => redeem(code(), { client_id: 'other' })).toThrow(/invalid or expired/);
    expect(() => redeem(code(), { redirect_uri: 'https://claude.com/api/mcp/auth_callback' })).toThrow(/invalid or expired/);
  });

  it('expires access tokens and refreshes them', async () => {
    const tokens = redeem(code());
    now += OAuthService.ACCESS_TTL_MS;
    await expect(oauth.verifyAccessToken(tokens.access_token)).rejects.toMatchObject({ code: 'invalid_token' });
    const next = refresh(tokens.refresh_token);
    await expect(oauth.verifyAccessToken(next.access_token)).resolves.toBeDefined();
    await expect(oauth.verifyAccessToken(next.refresh_token)).rejects.toMatchObject({ code: 'invalid_token' });
  });

  it('allows a quick refresh retry, and ends the connection on a late reuse', async () => {
    const tokens = redeem(code());
    refresh(tokens.refresh_token);
    now += OAuthService.REFRESH_GRACE_MS;
    const retry = refresh(tokens.refresh_token);
    now += 1;
    expect(() => refresh(tokens.refresh_token)).toThrow(/invalid or expired/);
    await expect(oauth.verifyAccessToken(retry.access_token)).rejects.toMatchObject({ code: 'invalid_token' });
    expect(oauth.grants()).toEqual([]);
  });

  it('revokes at once', async () => {
    const tokens = redeem(code());
    const [grant] = oauth.grants();
    expect(oauth.revoke(grant?.id ?? '')).toBe(true);
    await expect(oauth.verifyAccessToken(tokens.access_token)).rejects.toMatchObject({ code: 'invalid_token' });
    expect(() => refresh(tokens.refresh_token)).toThrow(/invalid or expired/);
    expect(oauth.revoke(grant?.id ?? '')).toBe(false);
  });
});
