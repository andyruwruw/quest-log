import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { ConfigFile } from '../src/config-file.js';
import { Paths } from '../src/paths.js';
import { TokenFile } from '../src/token-file.js';

describe('config and token files', () => {
  let home: string;
  let paths: Paths;

  beforeEach(async () => {
    home = await mkdtemp(path.join(tmpdir(), 'ql-config-'));
    paths = Paths.resolve({ QUEST_LOG_HOME: home });
    await paths.ensure();
  });

  afterEach(async () => {
    await rm(home, { recursive: true, force: true });
  });

  it('stays on this device by default', async () => {
    expect(await ConfigFile.load(paths, {})).toEqual({
      host: '127.0.0.1',
      port: 47823,
      allowedHosts: [],
      lanViewers: false,
      mcp: { host: '127.0.0.1', port: 47825 },
    });
  });

  it('reads the file, lets QUEST_LOG_PORT win, and names what is wrong', async () => {
    await writeFile(paths.configFile, '{"host":"0.0.0.0","port":5000}');
    expect(await ConfigFile.load(paths, { QUEST_LOG_PORT: '6000' })).toMatchObject({ host: '0.0.0.0', port: 6000 });
    await writeFile(paths.configFile, '{"hots":"0.0.0.0"}');
    await expect(ConfigFile.load(paths, {})).rejects.toThrow(/hots/);
    await writeFile(paths.configFile, '{');
    await expect(ConfigFile.load(paths, {})).rejects.toThrow(/not valid JSON/);
  });

  it('makes one token, readable only by its owner', async () => {
    const token = await new TokenFile(paths.tokenFile).ensure();
    expect(token).toMatch(/^ql_[\w-]{43}$/);
    expect(await new TokenFile(paths.tokenFile).ensure()).toBe(token);
    expect((await readFile(paths.tokenFile, 'utf8')).trim()).toBe(token);
    if (process.platform !== 'win32') {
      expect((await stat(paths.tokenFile)).mode & 0o777).toBe(0o600);
    }
  });
});
