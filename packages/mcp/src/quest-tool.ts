import { QuestClientError } from '@quest-log/core';

import type { CallToolResult, McpServer, ToolAnnotations } from '@modelcontextprotocol/server';
import type { QuestClient } from '@quest-log/core';
import type { AgentContext } from '@quest-log/sdk';
import type { z } from 'zod';

export interface ToolContext {
  client: QuestClient;
  agent: AgentContext;
}

export abstract class QuestTool<Input extends z.ZodObject = z.ZodObject> {
  abstract readonly name: string;

  abstract readonly description: string;

  abstract readonly input: Input;

  abstract readonly annotations: ToolAnnotations;

  protected abstract _run(context: ToolContext, args: z.output<Input>): Promise<string>;

  register(server: McpServer, context: ToolContext): void {
    server.registerTool(
      this.name,
      {
        description: this.description,
        inputSchema: this.input as z.ZodObject,
        annotations: this.annotations,
      },
      async (args): Promise<CallToolResult> => {
        try {
          return QuestTool._result(await this._run(context, args as z.output<Input>));
        } catch (error) {
          if (error instanceof QuestClientError) {
            return { ...QuestTool._result(error.message), isError: true };
          }
          process.stderr.write(`${this.name}: ${error instanceof Error ? error.stack : String(error)}\n`);
          return { ...QuestTool._result('Something went wrong in quest-log'), isError: true };
        }
      },
    );
  }

  private static _result(text: string): CallToolResult {
    return { content: [{ type: 'text', text }] };
  }
}

export abstract class ReadTool<Input extends z.ZodObject> extends QuestTool<Input> {
  readonly annotations: ToolAnnotations = { readOnlyHint: true, openWorldHint: false };

  protected static _lines<T>(rows: T[], line: (row: T) => string, empty: string): string {
    return rows.length > 0 ? rows.map(line).join('\n') : empty;
  }
}

export abstract class WriteTool<Input extends z.ZodObject> extends QuestTool<Input> {
  readonly annotations: ToolAnnotations = {
    readOnlyHint: false,
    destructiveHint: false,
    openWorldHint: false,
  };
}
