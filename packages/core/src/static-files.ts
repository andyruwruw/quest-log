import { readFile } from 'node:fs/promises';
import path from 'node:path';

export interface StaticFile {
  body: Buffer;
  type: string;
  immutable: boolean;
}

export class StaticFiles {
  private static readonly _TYPES: Record<string, string> = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.ico': 'image/x-icon',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ttf': 'font/ttf',
    '.woff2': 'font/woff2',
  };

  private readonly _root: string;

  constructor(root: string) {
    this._root = path.resolve(root);
  }

  async find(pathname: string): Promise<StaticFile | undefined> {
    const file = path.join(this._root, pathname);
    if (path.extname(file) === '') {
      return this._load(path.join(this._root, 'index.html'));
    }
    return file.startsWith(this._root + path.sep) ? this._load(file) : undefined;
  }

  private async _load(file: string): Promise<StaticFile | undefined> {
    try {
      return {
        body: await readFile(file),
        type: StaticFiles._TYPES[path.extname(file)] ?? 'application/octet-stream',
        immutable: file.startsWith(path.join(this._root, 'assets') + path.sep),
      };
    } catch {
      return undefined;
    }
  }
}
