import { readFile } from 'node:fs/promises';

export class Fixtures {
  private static readonly _ROOT = new URL('../fixtures/', import.meta.url);

  static async load<T>(name: string): Promise<T> {
    const raw = await readFile(new URL(`${name}.json`, Fixtures._ROOT), 'utf8');
    return JSON.parse(raw) as T;
  }
}
