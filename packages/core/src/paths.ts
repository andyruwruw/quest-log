import { mkdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export class Paths {
  readonly configDir: string;

  readonly stateDir: string;

  constructor(configDir: string, stateDir: string) {
    this.configDir = configDir;
    this.stateDir = stateDir;
  }

  static resolve(env: NodeJS.ProcessEnv = process.env): Paths {
    const home = env.QUEST_LOG_HOME;
    if (home) {
      return new Paths(path.join(home, 'config'), path.join(home, 'state'));
    }
    return new Paths(
      path.join(os.homedir(), '.config', 'quest-log'),
      path.join(os.homedir(), '.local', 'state', 'quest-log'),
    );
  }

  get configFile(): string {
    return path.join(this.configDir, 'config.json');
  }

  get tokenFile(): string {
    return path.join(this.configDir, 'token');
  }

  get storeFile(): string {
    return path.join(this.stateDir, 'quest-log.sqlite');
  }

  get authFile(): string {
    return path.join(this.stateDir, 'mcp-auth.sqlite');
  }

  async ensure(): Promise<void> {
    await mkdir(this.configDir, { recursive: true, mode: 0o700 });
    await mkdir(this.stateDir, { recursive: true, mode: 0o700 });
  }
}
