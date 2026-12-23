import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createReminder, listReminders, openDatabase } from '@skybot/database';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { deliverDueReminders } from '../src/services/reminders.js';
import { discordError, startClient, stubDiscord } from './discord.js';

let directory: string;
let path: string;
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'skybot-'));
  path = join(directory, 'skybot.db');
});
afterEach(() => rmSync(directory, { recursive: true }));

const reminder = { userId: '1', channelId: '2', text: 'stretch' };

/** Saves reminders, closes the database as a stop would, and opens it again. */
async function restartWith(...dueIn: number[]) {
  const before = openDatabase(path);
  for (const ms of dueIn) createReminder(before, { ...reminder, dueAt: new Date(Date.now() + ms) });
  before.$client.close();
  return startClient({}, openDatabase(path));
}

test('delivers a reminder that came due while the bot was stopped, once', async () => {
  const sent = stubDiscord();
  const client = await restartWith(-60_000, 60_000);
  await deliverDueReminders(client);
  await deliverDueReminders(client);

  const messages = sent.filter(({ path }) => path === '/channels/2/messages');
  expect(messages).toHaveLength(1);
  expect(messages[0]?.body.content).toContain('stretch');
  expect(listReminders(client.db, '1')).toHaveLength(1);
  client.db.$client.close();
});

test('falls back to a direct message when the channel is gone', async () => {
  const sent = stubDiscord(({ path }) => {
    if (path === '/channels/2/messages') return discordError(404, 10003);
    if (path === '/users/@me/channels') return { body: { id: '3', type: 1 } };
    return undefined;
  });
  const client = await restartWith(-1);
  await deliverDueReminders(client);

  expect(sent.some(({ path }) => path === '/channels/3/messages')).toBe(true);
  expect(listReminders(client.db, '1')).toHaveLength(0);
  client.db.$client.close();
});

test('keeps the reminder when Discord fails for another reason', async () => {
  stubDiscord(({ path }) =>
    path === '/channels/2/messages' ? discordError(400, 40000) : undefined,
  );
  const client = await restartWith(-1);
  await deliverDueReminders(client);
  expect(listReminders(client.db, '1')).toHaveLength(1);
  client.db.$client.close();
});
