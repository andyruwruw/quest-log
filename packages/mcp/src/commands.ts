import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { ConfigFile, Paths, QuestClient } from '@quest-log/core';

import { AuthStore } from './auth-store.js';
import { HttpApp } from './http-app.js';
import { OAuthService } from './oauth-service.js';
import { ToolServer } from './tool-server.js';

import type { Config } from '@quest-log/core';

export abstract class Command {
  abstract readonly usage: string;

  abstract readonly summary: string;

  abstract run(args: string[]): Promise<void>;
}

export class StdioCommand extends Command {
  readonly usage = 'stdio';

  readonly summary = 'Serve one local agent over stdin and stdout (the default)';

  async run(): Promise<void> {
    const client = await QuestClient.fromEnvironment();
    const agent = {
      cwd: process.cwd(),
      agent: process.env.QUEST_LOG_AGENT ?? 'agent',
    };
    serveStdio(() => ToolServer.create({ client, agent }));
  }
}

abstract class HostCommand extends Command {
  async run(args: string[]): Promise<void> {
    const paths = Paths.resolve();
    await paths.ensure();
    const config = await ConfigFile.load(paths);
    if (!config.mcp.publicUrl) {
      throw new Error(`Set mcp.publicUrl in ${paths.configFile} to the https address Claude will use. See docs/mcp.md.`);
    }
    const store = new AuthStore(paths.authFile);
    try {
      await this._run(new OAuthService(store, config.mcp.publicUrl), config, args);
    } finally {
      store.close();
    }
  }

  protected abstract _run(oauth: OAuthService, config: Config, args: string[]): Promise<void>;
}

export class ServeCommand extends HostCommand {
  readonly usage = 'serve';

  readonly summary = 'Serve Claude over HTTP with OAuth, behind a tunnel';

  protected async _run(oauth: OAuthService, config: Config): Promise<void> {
    const app = new HttpApp(oauth, await QuestClient.fromEnvironment());
    await app.listen(config.mcp.host, config.mcp.port);
    process.stdout.write(`quest-log MCP on http://${config.mcp.host}:${config.mcp.port}, public at ${oauth.resource.href}\n`);
    await new Promise<void>((resolve): void => {
      process.once('SIGINT', resolve);
      process.once('SIGTERM', resolve);
    });
    await app.close();
  }
}

export class ConnectCommand extends HostCommand {
  readonly usage = 'connect';

  readonly summary = 'Show what to enter in Claude, with a fresh approval code';

  protected async _run(oauth: OAuthService): Promise<void> {
    const minutes = OAuthService.APPROVAL_TTL_MS / 60_000;
    process.stdout.write([
      `Connector URL    ${oauth.resource.href}`,
      `OAuth client ID  ${oauth.client().id}`,
      `Approval code    ${oauth.createApprovalCode()}  (one use, ${minutes} minutes)`,
      '',
    ].join('\n'));
  }
}

export class GrantsCommand extends HostCommand {
  readonly usage = 'grants';

  readonly summary = 'List live connections';

  protected async _run(oauth: OAuthService): Promise<void> {
    const lines = oauth.grants().map((grant): string => (
      `${grant.id}  made ${new Date(grant.created_at).toISOString()}  last used ${new Date(grant.last_used_at).toISOString()}\n`
    ));
    process.stdout.write(lines.join('') || 'No connections.\n');
  }
}

export class RevokeCommand extends HostCommand {
  readonly usage = 'revoke <id>';

  readonly summary = 'End a connection at once';

  protected async _run(oauth: OAuthService, _config: Config, args: string[]): Promise<void> {
    if (!oauth.revoke(args[0] ?? '')) {
      throw new Error('No connection with that id. Run "quest-log-mcp grants" to list them.');
    }
    process.stdout.write('Revoked.\n');
  }
}
