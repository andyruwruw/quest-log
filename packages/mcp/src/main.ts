#!/usr/bin/env node
import {
  ConnectCommand,
  GrantsCommand,
  RevokeCommand,
  ServeCommand,
  StdioCommand,
} from './commands.js';

import type { Command } from './commands.js';

const COMMANDS: Command[] = [
  new StdioCommand(),
  new ServeCommand(),
  new ConnectCommand(),
  new GrantsCommand(),
  new RevokeCommand(),
];

const [name = 'stdio', ...args] = process.argv.slice(2);
const command = COMMANDS.find((c: Command): boolean => c.usage.split(' ')[0] === name);

if (command) {
  try {
    await command.run(args);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
} else {
  const lines = COMMANDS.map((c: Command): string => `  ${c.usage.padEnd(14)}${c.summary}`);
  process.stderr.write(`Usage: quest-log-mcp [command]\n${lines.join('\n')}\n`);
  process.exitCode = 64;
}
