import { readFile } from 'node:fs/promises';

import {
  describe,
  expect,
  it,
} from 'vitest';

import { ManifestValidator } from '../src/manifest.js';

describe('ManifestValidator', () => {
  it('accepts the demo plugin manifest', async () => {
    const raw = await readFile(new URL('../../../plugins/demo/plugin.json', import.meta.url), 'utf8');
    const result = ManifestValidator.validate(JSON.parse(raw));
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it('rejects a manifest without permissions', () => {
    const result = ManifestValidator.validate({
      id: 'x',
      version: '1.0.0',
      sdk: '^0.1.0',
      entries: { server: 'dist/server.js' },
    });
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toContain('permissions');
  });
});
