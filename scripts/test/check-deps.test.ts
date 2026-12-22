import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { DependencyCheck } from '../check-deps.js';

describe('DependencyCheck', () => {
  let root: string;

  const write = async (rel: string, content: string): Promise<void> => {
    const file = path.join(root, rel);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, content);
  };

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'ql-deps-'));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('passes clean imports', async () => {
    await write('packages/core/src/index.ts', "import { SDK_VERSION } from '@quest-log/sdk';\n");
    await write('plugins/demo/src/server.ts', "import type { Plugin } from '@quest-log/sdk';\nimport { Fixtures } from './fixtures.js';\n");
    expect(await new DependencyCheck(root).run()).toEqual([]);
  });

  it('flags core importing a plugin package or plugin file', async () => {
    await write('packages/core/src/a.ts', "import demo from '@quest-log/plugin-demo';\n");
    await write('packages/web/src/b.ts', "import x from '../../../plugins/demo/src/server';\n");
    const violations = await new DependencyCheck(root).run();
    expect(violations.map((v) => v.specifier).sort()).toEqual(['../../../plugins/demo/src/server', '@quest-log/plugin-demo']);
  });

  it('flags plugins importing core or escaping their directory', async () => {
    await write('plugins/demo/src/a.ts', "import { x } from '@quest-log/core';\nconst y = await import('../../other/src/y.js');\n");
    const violations = await new DependencyCheck(root).run();
    expect(violations).toHaveLength(2);
  });

  it('allows the temporary demo fixtures alias in core packages', async () => {
    await write('packages/web/src/api/demo.ts', "import items from '@demo-fixtures/items.json';\n");
    expect(await new DependencyCheck(root).run()).toEqual([]);
  });
});
