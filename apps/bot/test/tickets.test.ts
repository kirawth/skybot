import { findOpenTicket, findTicketByChannel, saveTicketSettings } from '@skybot/database';
import type { GuildCommandContext } from 'seyfert';
import { expect, test, vi } from 'vitest';
import { canClose, closeTicket, openTicket } from '../src/services/tickets.js';
import { discordError, startClient, stubDiscord } from './discord.js';

const settings = {
  guildId: '10',
  categoryId: '11',
  staffRoleId: '12',
  transcriptChannelId: '13',
};
const opener = { id: '20', username: 'opener' };
const CHANNEL = '30';

async function setUp(transcriptWorks = true) {
  let channelExists = false;
  const sent = stubDiscord(({ method, path }) => {
    if (method === 'POST' && path === '/guilds/10/channels') {
      channelExists = true;
      return { body: { id: CHANNEL, type: 0, guild_id: '10' } };
    }
    if (path === `/channels/${CHANNEL}` && method === 'GET')
      return channelExists ? { body: { id: CHANNEL, type: 0 } } : discordError(404, 10003);
    if (path === `/channels/${CHANNEL}/messages` && method === 'GET')
      return {
        body: [
          {
            id: '40',
            channel_id: CHANNEL,
            author: opener,
            content: 'It broke',
            timestamp: '2026-01-02T03:04:05.000Z',
            mentions: [],
            attachments: [],
            embeds: [],
          },
        ],
      };
    if (path === '/channels/13/messages' && !transcriptWorks) return discordError(403, 50013);
    return undefined;
  });
  const client = await startClient();
  saveTicketSettings(client.db, settings);
  const context = (member: { id: string; roles: { keys: string[] } }) =>
    ({
      client,
      channelId: CHANNEL,
      guildId: '10',
      author: { id: member.id, username: 'closer' },
      member,
      deferReply: vi.fn(),
      editResponse: vi.fn(),
    }) as unknown as GuildCommandContext;
  return {
    client,
    sent,
    context,
    deleteChannel: () => {
      channelExists = false;
    },
    created: () => sent.filter(({ path }) => path === '/guilds/10/channels'),
    deleted: () =>
      sent.filter(({ method, path }) => method === 'DELETE' && path === `/channels/${CHANNEL}`),
  };
}

test('only the opener and the staff role can close', () => {
  const member = (id: string, ...keys: string[]) => ({ id, roles: { keys } });
  expect(canClose({ openerId: '20' }, settings, member('20'))).toBe(true);
  expect(canClose({ openerId: '20' }, settings, member('21', '12'))).toBe(true);
  expect(canClose({ openerId: '20' }, settings, member('21', '99'))).toBe(false);
});

test('a double click creates one channel', async () => {
  const { client, created } = await setUp();
  const results = await Promise.allSettled([
    openTicket(client, '10', opener),
    openTicket(client, '10', opener),
  ]);
  expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
  expect(created()).toHaveLength(1);
});

test('reopens when the old channel was deleted while the bot was offline', async () => {
  const { client, created, deleteChannel } = await setUp();
  await openTicket(client, '10', opener);
  await expect(openTicket(client, '10', opener)).rejects.toThrow(/already have an open ticket/);
  deleteChannel();
  // The stub hands out the same channel ID again, which only works if the old row was closed.
  await openTicket(client, '10', opener).catch(() => undefined);
  expect(created()).toHaveLength(2);
});

test('explains a deleted category and lets the member try again', async () => {
  stubDiscord(({ path }) =>
    path === '/guilds/10/channels' ? discordError(400, 50035) : undefined,
  );
  const client = await startClient();
  saveTicketSettings(client.db, settings);
  await expect(openTicket(client, '10', opener)).rejects.toThrow(/run \/ticket setup/);
  expect(findOpenTicket(client.db, '10', opener.id)).toBeUndefined();
});

test('sends the transcript before deleting the channel', async () => {
  const { client, sent, context, deleted } = await setUp();
  await openTicket(client, '10', opener);
  await closeTicket(context({ id: '20', roles: { keys: [] } }));

  const transcript = sent.find(({ path }) => path === '/channels/13/messages');
  expect(transcript?.body.fileText).toBe('[2026-01-02 03:04 UTC] opener: It broke');
  expect(deleted()).toHaveLength(1);
  expect(findTicketByChannel(client.db, CHANNEL)).toBeUndefined();
});

test('keeps the channel when the transcript fails', async () => {
  const { client, context, deleted } = await setUp(false);
  await openTicket(client, '10', opener);
  await expect(closeTicket(context({ id: '20', roles: { keys: [] } }))).rejects.toThrow(
    /transcript/,
  );
  expect(deleted()).toHaveLength(0);
  expect(findTicketByChannel(client.db, CHANNEL)).toBeDefined();
});
