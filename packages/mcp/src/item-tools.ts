import { Schemas } from '@quest-log/core';
import { z } from 'zod';

import { ReadTool, WriteTool } from './quest-tool.js';

import type { Item, QuestSummary } from '@quest-log/sdk';
import type { ToolContext } from './quest-tool.js';

class ItemFields {
  static readonly TITLE = Schemas.TITLE.describe('One short line, shown on the board');

  static readonly BODY = Schemas.BODY.optional().describe('Detail, when the title is not enough');

  static readonly PROJECT = Schemas.NAME.optional()
    .describe('Project to file it under, such as "quest-log". Reuse a name from list_projects when one fits. Left out, it goes under the current folder\'s name, or "inbox".');
}

export class AddItemTool extends WriteTool<typeof AddItemTool.INPUT> {
  static readonly INPUT = z.object({
    kind: z.enum(['note', 'done', 'link'])
      .describe('note: something worth knowing. done: work that finished. link: a page to open; needs url.'),
    title: ItemFields.TITLE,
    body: ItemFields.BODY,
    url: Schemas.HTTP_URL.optional().describe('Page to open from the board, http or https'),
    project: ItemFields.PROJECT,
  });

  readonly name = 'add_item';

  readonly description = 'Add a note, a finished piece of work, or a link to the feed on the person\'s quest-log board. For something still to do, use add_todo. For a question to the person, use add_ask.';

  readonly input = AddItemTool.INPUT;

  protected async _run({ client, agent }: ToolContext, args: z.output<typeof AddItemTool.INPUT>): Promise<string> {
    const { project, ...item } = args;
    const added = await client.addItem({ ...item, quest: project, context: agent });
    return `Added ${added.kind} ${added.id} to ${added.questId}: ${added.title}`;
  }
}

export class AddAskTool extends WriteTool<typeof AddAskTool.INPUT> {
  static readonly INPUT = z.object({
    question: ItemFields.TITLE.describe('The question, as one short line'),
    body: ItemFields.BODY.describe('Background or options the person needs to decide'),
    project: ItemFields.PROJECT,
  });

  readonly name = 'add_ask';

  readonly description = 'Pin a question for the person to the top of their quest-log board. The board cannot send an answer back yet, so this only gets their attention: ask in the conversation too when you need the reply.';

  readonly input = AddAskTool.INPUT;

  protected async _run({ client, agent }: ToolContext, args: z.output<typeof AddAskTool.INPUT>): Promise<string> {
    const added = await client.addItem({
      kind: 'ask',
      title: args.question,
      body: args.body,
      quest: args.project,
      context: agent,
    });
    return `Added ask ${added.id} to ${added.questId}: ${added.title}\nNo answer will come back through quest-log.`;
  }
}

export class ListItemsTool extends ReadTool<typeof ListItemsTool.INPUT> {
  static readonly INPUT = z.object({
    project: Schemas.NAME.optional().describe('Only this project'),
    kind: Schemas.ITEM_KIND.optional().describe('Only this kind'),
    query: z.string().max(200).optional().describe('Only items whose title or body contains this text'),
    limit: z.int().min(1).max(100).default(30),
  });

  readonly name = 'list_items';

  readonly description = 'List feed items on the quest-log board, newest first. Check here before adding something that may already be there.';

  readonly input = ListItemsTool.INPUT;

  protected async _run({ client }: ToolContext, args: z.output<typeof ListItemsTool.INPUT>): Promise<string> {
    const items = await client.listItems({
      quest: args.project,
      kind: args.kind,
      q: args.query,
      limit: args.limit,
    });
    return ReadTool._lines(items, ListItemsTool._line, 'No items match.');
  }

  private static _line(item: Item): string {
    const line = [
      `[${item.id}] ${item.createdAt} ${item.kind} in ${item.questId}: ${item.title}`,
      item.url,
      item.source.agent && `from ${item.source.agent}`,
    ].filter(Boolean).join(' | ');
    return item.body ? `${line}\n    ${item.body.replaceAll('\n', '\n    ')}` : line;
  }
}

export class ListProjectsTool extends ReadTool<typeof ListProjectsTool.INPUT> {
  static readonly INPUT = z.object({});

  readonly name = 'list_projects';

  readonly description = 'List the projects on the quest-log board, most recently active first.';

  readonly input = ListProjectsTool.INPUT;

  protected async _run({ client }: ToolContext): Promise<string> {
    return ReadTool._lines(
      await client.listQuests(),
      (quest: QuestSummary): string => `${quest.id}: ${quest.items} items, last ${quest.lastActivity}`,
      'No projects yet. Adding an item with a project name creates one.',
    );
  }
}
