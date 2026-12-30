import { z } from 'zod';

export class Schemas {
  static readonly TITLE = z.string()
    .overwrite((value: string): string => value.replace(/\s+/g, ' '))
    .trim()
    .min(1)
    .max(200);

  static readonly NAME = z.string().trim().min(1).max(64);

  static readonly BODY = z.string().max(8000);

  static readonly WAITING_ON = z.string().trim().min(1).max(120);

  static readonly LABELS = z.array(z.string().trim().min(1).max(32))
    .overwrite((labels: string[]): string[] => [...new Set(labels)])
    .max(8);

  static readonly DUE = z.iso.date();

  static readonly HTTP_URL = z.url({ protocol: /^https?$/ }).max(2000);

  static readonly TODO_STATUS = z.enum(['pending', 'running', 'done', 'error']);

  static readonly ITEM_KIND = z.enum(['ask', 'done', 'note', 'panel', 'artifact', 'link']);

  private static readonly _CONTEXT = z.strictObject({
    cwd: z.string().max(1000),
    sessionId: z.string().max(200).optional(),
    agent: Schemas.NAME.optional(),
    env: z.record(z.string(), z.string()).optional(),
  });

  static readonly NEW_ITEM = z.strictObject({
    // Panels and artifacts have their own routes in later milestones.
    kind: z.enum(['ask', 'done', 'note', 'link']),
    title: Schemas.TITLE,
    body: Schemas.BODY.optional(),
    url: Schemas.HTTP_URL.optional(),
    quest: Schemas.NAME.optional(),
    pinned: z.boolean().optional(),
    context: Schemas._CONTEXT.optional(),
  }).refine(
    (item): boolean => item.kind !== 'link' || item.url !== undefined,
    { path: ['url'], message: 'A link needs a url' },
  );

  static readonly ITEM_FILTER = z.strictObject({
    quest: Schemas.NAME.optional(),
    kind: Schemas.ITEM_KIND.optional(),
    q: z.string().max(200).optional(),
    limit: z.coerce.number().int().min(1).max(500).default(200),
  });

  static readonly NEW_TODO = z.strictObject({
    title: Schemas.TITLE,
    status: Schemas.TODO_STATUS.optional(),
    owner: Schemas.NAME.optional(),
    waitingOn: Schemas.WAITING_ON.optional(),
    category: Schemas.NAME.optional(),
    labels: Schemas.LABELS.optional(),
    due: Schemas.DUE.optional(),
    context: Schemas._CONTEXT.optional(),
  });

  static readonly TODO_PATCH = z.strictObject({
    title: Schemas.TITLE.optional(),
    status: Schemas.TODO_STATUS.optional(),
    owner: Schemas.NAME.nullable().optional(),
    waitingOn: Schemas.WAITING_ON.nullable().optional(),
    category: Schemas.NAME.nullable().optional(),
    labels: Schemas.LABELS.optional(),
    due: Schemas.DUE.nullable().optional(),
  }).refine(
    (patch): boolean => Object.keys(patch).length > 0,
    { message: 'Nothing to change' },
  );

  static readonly TODO_FILTER = z.strictObject({
    status: Schemas.TODO_STATUS.optional(),
    limit: z.coerce.number().int().min(1).max(500).default(200),
  });
}

export type ItemFilter = z.input<typeof Schemas.ITEM_FILTER>;

export type TodoFilter = z.input<typeof Schemas.TODO_FILTER>;
