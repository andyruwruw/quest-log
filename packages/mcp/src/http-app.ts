import { createServer } from 'node:http';

import { toNodeHandler } from '@modelcontextprotocol/node';
import {
  createMcpHandler,
  getOAuthProtectedResourceMetadataUrl,
  OAuthError,
  oauthMetadataResponse,
  requireBearerAuth,
} from '@modelcontextprotocol/server';

import { ConsentPage } from './consent-page.js';
import { AuthorizeError, OAuthService } from './oauth-service.js';
import { ToolServer } from './tool-server.js';

import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AuthInfo, AuthMetadataOptions, McpHttpHandler } from '@modelcontextprotocol/server';
import type { QuestClient } from '@quest-log/core';

export class HttpApp {
  static readonly AUTHORIZE_PATH = '/mcp-oauth/authorize';

  static readonly APPROVE_PATH = '/mcp-oauth/approve';

  static readonly TOKEN_PATH = '/mcp-oauth/token';

  private static readonly _MAX_BODY_BYTES = 256 * 1024;

  private readonly _oauth: OAuthService;

  private readonly _metadata: AuthMetadataOptions;

  private readonly _authenticate: (request: Request) => Promise<AuthInfo | Response>;

  private readonly _mcp: McpHttpHandler;

  private readonly _server: Server;

  constructor(oauth: OAuthService, client: QuestClient) {
    this._oauth = oauth;
    this._metadata = {
      resourceServerUrl: oauth.resource,
      resourceName: 'quest-log',
      scopesSupported: [OAuthService.SCOPE],
      oauthMetadata: {
        issuer: oauth.issuer,
        authorization_endpoint: `${oauth.issuer}${HttpApp.AUTHORIZE_PATH}`,
        token_endpoint: `${oauth.issuer}${HttpApp.TOKEN_PATH}`,
        response_types_supported: ['code'],
        grant_types_supported: ['authorization_code', 'refresh_token'],
        code_challenge_methods_supported: ['S256'],
        token_endpoint_auth_methods_supported: ['none'],
        scopes_supported: [OAuthService.SCOPE, 'offline_access'],
        authorization_response_iss_parameter_supported: true,
      },
    };
    this._authenticate = requireBearerAuth({
      verifier: oauth,
      requiredScopes: [OAuthService.SCOPE],
      expectedResource: oauth.resource,
      resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(oauth.resource),
    });
    // Every Claude surface on the account shares one connector, so Duet can't be told apart from the rest.
    this._mcp = createMcpHandler(() => ToolServer.create({ client, agent: { cwd: '', agent: 'claude' } }));
    const listener = toNodeHandler(
      { fetch: (request: Request): Promise<Response> => this.fetch(request) },
      {
        maxRequestBodySize: HttpApp._MAX_BODY_BYTES,
        onerror: (error: Error): void => {
          process.stderr.write(`${error.stack ?? error.message}\n`);
        },
      },
    );
    this._server = createServer((request, response): void => {
      void listener(request, response);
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
    await this._mcp.close();
    const closed = new Promise<void>((resolve): void => {
      this._server.close((): void => resolve());
    });
    this._server.closeAllConnections();
    await closed;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    switch (`${request.method} ${url.pathname}`) {
      case `GET ${HttpApp.AUTHORIZE_PATH}`:
        return this._authorize(url.searchParams);
      case `POST ${HttpApp.APPROVE_PATH}`:
        return this._approve(await HttpApp._form(request));
      case `POST ${HttpApp.TOKEN_PATH}`:
        return this._token(await HttpApp._form(request));
    }
    if (url.pathname === this._oauth.resource.pathname) {
      return this._call(request);
    }
    return oauthMetadataResponse(request, this._metadata) ?? Response.json({ error: 'not_found' }, { status: 404 });
  }

  private async _call(request: Request): Promise<Response> {
    if (request.headers.has('origin')) {
      return Response.json({ error: 'Browser requests are refused' }, { status: 403 });
    }
    const auth = await this._authenticate(request);
    return auth instanceof Response ? auth : this._mcp.fetch(request, { authInfo: auth });
  }

  private _authorize(query: URLSearchParams): Response {
    try {
      const { id, redirectOrigin } = this._oauth.startRequest(query);
      return ConsentPage.consent({ requestId: id, redirectOrigin });
    } catch (error) {
      if (!(error instanceof AuthorizeError)) {
        throw error;
      }
      return error.redirect ? HttpApp._redirect(error.redirect) : ConsentPage.problem(error.message);
    }
  }

  private _approve(form: URLSearchParams): Response {
    const requestId = form.get('request') ?? '';
    const target = form.get('decision') === 'approve'
      ? this._oauth.approve(requestId, form.get('code') ?? '')
      : this._oauth.deny(requestId);
    if (target) {
      return ConsentPage.leave(target);
    }
    const waiting = this._oauth.findRequest(requestId);
    return waiting
      ? ConsentPage.consent({ requestId, ...waiting, error: 'That code is wrong or has expired. Run the command again for a new one.' })
      : ConsentPage.problem('This connection request has expired. Start again from Claude.');
  }

  private _token(form: URLSearchParams): Response {
    const headers = { 'Cache-Control': 'no-store', Pragma: 'no-cache' };
    try {
      return Response.json(this._oauth.exchange(form), { headers });
    } catch (error) {
      if (!OAuthError.isInstance(error)) {
        throw error;
      }
      return Response.json(error.toResponseObject(), { status: 400, headers });
    }
  }

  private static async _form(request: Request): Promise<URLSearchParams> {
    const isForm = (request.headers.get('content-type') ?? '').startsWith('application/x-www-form-urlencoded');
    return new URLSearchParams(isForm ? await request.text() : '');
  }

  private static _redirect(location: string): Response {
    return new Response(null, {
      status: 303,
      headers: { Location: location, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
    });
  }
}
