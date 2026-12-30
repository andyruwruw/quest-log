import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

import { Platform } from './platform.js';

export class TokenFile {
  private readonly _file: string;

  private readonly _platform: Platform;

  constructor(file: string, platform: Platform = Platform.current()) {
    this._file = file;
    this._platform = platform;
  }

  async read(): Promise<string | undefined> {
    try {
      return (await readFile(this._file, 'utf8')).trim() || undefined;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return undefined;
      }
      throw error;
    }
  }

  async ensure(): Promise<string> {
    const existing = await this.read();
    if (existing) {
      return existing;
    }
    const token = `ql_${randomBytes(32).toString('base64url')}`;
    await writeFile(this._file, `${token}\n`, { mode: 0o600 });
    await this._platform.restrictToOwner(this._file);
    return token;
  }
}
