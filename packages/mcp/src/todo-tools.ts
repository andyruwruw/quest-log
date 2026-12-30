import { Schemas } from '@quest-log/core';
import { z } from 'zod';

import { ReadTool, WriteTool } from './quest-tool.js';

import type { Todo } from '@quest-log/sdk';
import type { ToolContext } from './quest-tool.js';

class TodoFields {
  static readonly TITLE = Schemas.TITLE.describe('What needs doing, as one short line');

  static readonly STATUS = Schemas.TODO_STATUS
    .describe('pending: not started. running: being worked on. done: finished. error: it failed or is stuck.');

  static readonly OWNER = Schemas.NAME.describe('Who does it: the person\'s name or an agent\'s name');

  static readonly WAITING_ON = Schemas.WAITING_ON
    .describe('What it is blocked on, in a word or two, such as "review" or "hardware"');

  static readonly CATEGORY = Schemas.NAME
    .describe('The one area it belongs to, such as "home" or "work". Reuse a category from list_todos when one fits.');

  static readonly LABELS = Schemas.LABELS
    .describe('Short tags, up to 8. Reuse labels from list_todos when they fit.');

  static readonly DUE = Schemas.DUE
    .describe('Deadline as a date in the person\'s time zone, YYYY-MM-DD. Only when they gave or agreed to one.');

  static line(todo: Todo): string {
    return [
      `[${todo.id}] ${todo.status}: ${todo.title}`,
      todo.owner && `owner: ${todo.owner}`,
      todo.waitingOn && `waiting on: ${todo.waitingOn}`,
      todo.category && `category: ${todo.category}`,
      todo.labels.length > 0 && `labels: ${todo.labels.join(', ')}`,
      todo.due && `due: ${todo.due}`,
      `active: ${todo.lastActive}`,
    ].filter(Boolean).join(' | ');
  }
}

export class AddTodoTool extends WriteTool<typeof AddTodoTool.INPUT> {
  static readonly INPUT = z.object({
    title: TodoFields.TITLE,
    status: TodoFields.STATUS.default('pending'),
    owner: TodoFields.OWNER.optional(),
    waiting_on: TodoFields.WAITING_ON.optional(),
    category: TodoFields.CATEGORY.optional(),
    labels: TodoFields.LABELS.optional(),
    due: TodoFields.DUE.optional(),
  });

  readonly name = 'add_todo';

  readonly description = 'Add a todo to the person\'s quest-log board. Check list_todos first so the same todo is not added twice.';

  readonly input = AddTodoTool.INPUT;

  protected async _run({ client, agent }: ToolContext, args: z.output<typeof AddTodoTool.INPUT>): Promise<string> {
    const { waiting_on: waitingOn, ...todo } = args;
    return `Added ${TodoFields.line(await client.addTodo({ ...todo, waitingOn, context: agent }))}`;
  }
}

export class UpdateTodoTool extends WriteTool<typeof UpdateTodoTool.INPUT> {
  static readonly INPUT = z.object({
    id: z.string().regex(/^t-[0-9a-f]+$/).describe('Todo id from list_todos, such as t-1a2b3c4d5e6f'),
    title: TodoFields.TITLE.optional(),
    status: TodoFields.STATUS.optional(),
    owner: TodoFields.OWNER.nullable().optional(),
    waiting_on: TodoFields.WAITING_ON.nullable().optional(),
    category: TodoFields.CATEGORY.nullable().optional(),
    labels: TodoFields.LABELS.optional(),
    due: TodoFields.DUE.nullable().optional(),
  });

  readonly name = 'update_todo';

  readonly description = 'Change a todo on the quest-log board, for example to mark it done. Only the fields you send change. labels replaces the whole list; null clears owner, waiting_on, category or due.';

  readonly input = UpdateTodoTool.INPUT;

  protected async _run({ client }: ToolContext, args: z.output<typeof UpdateTodoTool.INPUT>): Promise<string> {
    const { id, waiting_on: waitingOn, ...patch } = args;
    return `Updated ${TodoFields.line(await client.updateTodo(id, { ...patch, waitingOn }))}`;
  }
}

export class ListTodosTool extends ReadTool<typeof ListTodosTool.INPUT> {
  static readonly INPUT = z.object({
    status: Schemas.TODO_STATUS.optional().describe('Only this status'),
    limit: z.int().min(1).max(200).default(50),
  });

  readonly name = 'list_todos';

  readonly description = 'List todos on the quest-log board, unfinished ones first.';

  readonly input = ListTodosTool.INPUT;

  protected async _run({ client }: ToolContext, args: z.output<typeof ListTodosTool.INPUT>): Promise<string> {
    return ReadTool._lines(await client.listTodos(args), TodoFields.line, 'No todos match.');
  }
}
