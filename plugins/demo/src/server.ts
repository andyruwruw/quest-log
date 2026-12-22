import { Fixtures } from './fixtures.js';

import type {
  Plugin,
  PluginContext,
  Registrations,
  StatusRow,
  StatusSource,
} from '@quest-log/sdk';

class DemoStatusSource implements StatusSource {
  async poll(): Promise<StatusRow[]> {
    return Fixtures.load<StatusRow[]>('status');
  }
}

class DemoPlugin implements Plugin {
  readonly id = 'demo';

  async setup(ctx: PluginContext): Promise<Registrations> {
    ctx.log.info('demo plugin ready');
    return { status: [new DemoStatusSource()] };
  }
}

const plugin: Plugin = new DemoPlugin();

export default plugin;
