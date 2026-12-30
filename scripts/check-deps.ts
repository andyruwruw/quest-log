import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface Violation {
  file: string;
  specifier: string;
  reason: string;
}

export class DependencyCheck {
  static readonly CORE_PACKAGES = ['core', 'sdk', 'web', 'cli', 'mcp'];

  static readonly CORE_ALLOWED_ALIASES = [
    // Removed in M2a, when the web shell reads fixtures through the server.
    '@demo-fixtures/',
  ];

  private static readonly _IMPORT_PATTERN = /(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g;

  private static readonly _SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.mts', '.js', '.mjs']);

  private readonly _root: string;

  constructor(root: string) {
    this._root = root;
  }

  async run(): Promise<Violation[]> {
    const violations: Violation[] = [];
    for (const name of DependencyCheck.CORE_PACKAGES) {
      const dir = path.join(this._root, 'packages', name, 'src');
      for (const file of await DependencyCheck._sources(dir)) {
        violations.push(...await this._checkCoreFile(file));
      }
    }
    const pluginsDir = path.join(this._root, 'plugins');
    for (const plugin of await DependencyCheck._dirs(pluginsDir)) {
      const pluginRoot = path.join(pluginsDir, plugin);
      for (const file of await DependencyCheck._sources(path.join(pluginRoot, 'src'))) {
        violations.push(...await this._checkPluginFile(file, pluginRoot));
      }
    }
    return violations;
  }

  private async _checkCoreFile(file: string): Promise<Violation[]> {
    const pluginsDir = path.join(this._root, 'plugins') + path.sep;
    const out: Violation[] = [];
    for (const specifier of await DependencyCheck._imports(file)) {
      if (DependencyCheck.CORE_ALLOWED_ALIASES.some((a: string): boolean => specifier.startsWith(a))) {
        continue;
      }
      if (specifier.startsWith('@quest-log/plugin-')) {
        out.push({ file, specifier, reason: 'core packages must not import plugins' });
      } else if (specifier.startsWith('.') && path.resolve(path.dirname(file), specifier).startsWith(pluginsDir)) {
        out.push({ file, specifier, reason: 'core packages must not import plugin files' });
      }
    }
    return out;
  }

  private async _checkPluginFile(file: string, pluginRoot: string): Promise<Violation[]> {
    const out: Violation[] = [];
    for (const specifier of await DependencyCheck._imports(file)) {
      if (specifier.startsWith('@quest-log/') && specifier !== '@quest-log/sdk' && !specifier.startsWith('@quest-log/sdk/')) {
        out.push({ file, specifier, reason: 'plugins may only import @quest-log/sdk from this repo' });
      } else if (specifier.startsWith('.') && !path.resolve(path.dirname(file), specifier).startsWith(pluginRoot + path.sep)) {
        out.push({ file, specifier, reason: 'plugins must not import files outside their own directory' });
      }
    }
    return out;
  }

  private static async _imports(file: string): Promise<string[]> {
    const source = await readFile(file, 'utf8');
    return [...source.matchAll(DependencyCheck._IMPORT_PATTERN)].map((m: RegExpMatchArray): string => m[1] ?? '');
  }

  private static async _dirs(dir: string): Promise<string[]> {
    try {
      const entries = await readdir(dir, { withFileTypes: true });
      return entries.filter((e) => e.isDirectory()).map((e) => e.name);
    } catch {
      return [];
    }
  }

  private static async _sources(dir: string): Promise<string[]> {
    try {
      const entries = await readdir(dir, { withFileTypes: true, recursive: true });
      return entries
        .filter((e) => e.isFile() && DependencyCheck._SOURCE_EXTENSIONS.has(path.extname(e.name)))
        .map((e) => path.join(e.parentPath, e.name));
    } catch {
      return [];
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const violations = await new DependencyCheck(root).run();
  for (const v of violations) {
    process.stderr.write(`${path.relative(root, v.file)}: ${v.specifier} (${v.reason})\n`);
  }
  if (violations.length > 0) {
    process.exitCode = 1;
  } else {
    process.stdout.write('check:deps ok\n');
  }
}
