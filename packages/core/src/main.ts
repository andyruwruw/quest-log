#!/usr/bin/env node
import { fileURLToPath } from 'node:url';

import { ApiServer } from './api-server.js';
import { AuthGuard } from './auth-guard.js';
import { ConfigFile } from './config-file.js';
import { EventBus } from './event-bus.js';
import { Paths } from './paths.js';
import { StaticFiles } from './static-files.js';
import { Store } from './store.js';
import { TokenFile } from './token-file.js';

class ServerProcess {
  static async run(): Promise<void> {
    const paths = Paths.resolve();
    await paths.ensure();
    const config = await ConfigFile.load(paths);
    const token = await new TokenFile(paths.tokenFile).ensure();
    const store = new Store(paths.storeFile);
    const server = new ApiServer({
      store,
      guard: new AuthGuard(token, config),
      bus: new EventBus(),
      web: new StaticFiles(fileURLToPath(new URL('../../web/dist/', import.meta.url))),
    });

    try {
      await server.listen(config.host, config.port);
    } catch (error) {
      store.close();
      if ((error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
        throw new Error(`Port ${config.port} is taken. Is quest-log already running? Set "port" in ${paths.configFile} to use another.`, { cause: error });
      }
      throw error;
    }
    process.stdout.write(`quest-log server on http://${config.host}:${config.port}\ntoken: ${paths.tokenFile}\n`);

    const stop = (): void => {
      void server.close().then((): void => store.close());
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  }
}

try {
  await ServerProcess.run();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
