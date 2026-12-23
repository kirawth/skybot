import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Command } from 'seyfert';
import { expect, test } from 'vitest';
import { helpSections } from '../src/commands/info/help.js';
import { parseDuration } from '../src/lib/duration.js';

const directory = fileURLToPath(new URL('../src/commands', import.meta.url));
const files = readdirSync(directory, { recursive: true, encoding: 'utf8' }).filter((file) =>
  file.endsWith('.ts'),
);
const commands = await Promise.all(
  files.map(async (file): Promise<Command> => new (await import(join(directory, file))).default()),
);

test('every command has a category, so /help lists it', () => {
  expect(commands.length).toBeGreaterThan(20);
  for (const command of commands) expect(command.props.category, command.name).toBeDefined();
});

test('/help lists subcommands and fits in one message', () => {
  const text = helpSections(commands).join('\n');
  expect(text).toContain('`/logs set channel`');
  expect(text).toContain('`/ban`');
  expect(text.length).toBeLessThan(3900);
});

test.each([
  ['10m', 600_000],
  ['1h 30m', 5_400_000],
  ['2D', 172_800_000],
  ['0m', undefined],
  ['10', undefined],
  ['10m please', undefined],
])('parses the duration %s', (text, expected) => {
  expect(parseDuration(text)).toBe(expected);
});
