import { Ajv } from 'ajv';

import type { ErrorObject, ValidateFunction } from 'ajv';

export interface PluginPermissions {
  hosts: string[];
  fsRoots: string[];
  commands: string[];
}

export interface PluginEntries {
  server: string;
  web?: string;
}

export interface PluginManifest {
  id: string;
  version: string;
  sdk: string;
  description?: string;
  permissions: PluginPermissions;
  configSchema?: Record<string, unknown>;
  entries: PluginEntries;
}

export interface ManifestValidation {
  ok: boolean;
  errors: string[];
}

export class ManifestValidator {
  static readonly SCHEMA = {
    $id: 'https://quest-log.local/schemas/plugin.json',
    type: 'object',
    additionalProperties: false,
    required: ['id', 'version', 'sdk', 'permissions', 'entries'],
    properties: {
      $schema: { type: 'string' },
      id: { type: 'string', pattern: '^[a-z0-9][a-z0-9-]*$' },
      version: { type: 'string', pattern: '^[0-9]+[.][0-9]+[.][0-9]+' },
      sdk: { type: 'string', minLength: 1 },
      description: { type: 'string' },
      permissions: {
        type: 'object',
        additionalProperties: false,
        required: ['hosts', 'fsRoots', 'commands'],
        properties: {
          hosts: { type: 'array', items: { type: 'string' } },
          fsRoots: { type: 'array', items: { type: 'string' } },
          commands: { type: 'array', items: { type: 'string' } },
        },
      },
      configSchema: { type: 'object' },
      entries: {
        type: 'object',
        additionalProperties: false,
        required: ['server'],
        properties: {
          server: { type: 'string', minLength: 1 },
          web: { type: 'string', minLength: 1 },
        },
      },
    },
  } as const;

  private static _validate: ValidateFunction | undefined;

  static validate(manifest: unknown): ManifestValidation {
    ManifestValidator._validate ??= new Ajv({ allErrors: true }).compile(ManifestValidator.SCHEMA);
    const ok = ManifestValidator._validate(manifest);
    return {
      ok,
      errors: ok ? [] : ManifestValidator._format(ManifestValidator._validate.errors ?? []),
    };
  }

  private static _format(errors: ErrorObject[]): string[] {
    return errors.map((e: ErrorObject): string => `${e.instancePath || '/'} ${e.message ?? 'is invalid'}`);
  }
}
