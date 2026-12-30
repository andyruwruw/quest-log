import { execFile } from 'node:child_process';
import { chmod } from 'node:fs/promises';
import os from 'node:os';
import { promisify } from 'node:util';

export abstract class Platform {
  static current(): Platform {
    return process.platform === 'win32' ? new WindowsPlatform() : new PosixPlatform();
  }

  abstract restrictToOwner(file: string): Promise<void>;
}

export class PosixPlatform extends Platform {
  async restrictToOwner(file: string): Promise<void> {
    await chmod(file, 0o600);
  }
}

export class WindowsPlatform extends Platform {
  async restrictToOwner(file: string): Promise<void> {
    await promisify(execFile)('icacls', [
      file,
      '/inheritance:r',
      '/grant:r',
      `${os.userInfo().username}:F`,
    ]);
  }
}
