import { readFile } from 'node:fs/promises';

import { z } from 'zod';

import type { Paths } from './paths.js';

export type Config = z.output<typeof ConfigFile.SCHEMA>;

export class ConfigFile {
  private static readonly _PORT = z.int().min(1).max(65535);

  static readonly SCHEMA = z.strictObject({
    host: z.string().min(1).default('127.0.0.1'),
    port: ConfigFile._PORT.default(47823),
    allowedHosts: z.array(z.string().min(1)).default([]),
    lanViewers: z.boolean().default(false),
    mcp: z.strictObject({
      publicUrl: z.url({ protocol: /^https?$/ }).optional(),
      host: z.string().min(1).default('127.0.0.1'),
      port: ConfigFile._PORT.default(47825),
    }).prefault({}),
  });

  static async load(paths: Paths, env: NodeJS.ProcessEnv = process.env): Promise<Config> {
    const raw = await ConfigFile._read(paths.configFile);
    if (env.QUEST_LOG_PORT) {
      raw.port = Number(env.QUEST_LOG_PORT);
    }
    const parsed = ConfigFile.SCHEMA.safeParse(raw);
    if (!parsed.success) {
      throw new Error(`${paths.configFile} is invalid:\n${z.prettifyError(parsed.error)}`);
    }
    return parsed.data;
  }

  private static async _read(file: string): Promise<Record<string, unknown>> {
    let text: string;
    try {
      text = await readFile(file, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return {};
      }
      throw error;
    }
    try {
      return JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(`${file} is not valid JSON`);
    }
  }
}
