import { saveWelcomeSettings } from '@skybot/database';
import type { GuildCommandContext } from 'seyfert';
import { expect, test, vi } from 'vitest';
import SayCommand from '../src/commands/utility/say.js';
import { sendWelcome } from '../src/services/welcome.js';
import { startClient, stubDiscord } from './discord.js';

const EVERYTHING = '@everyone @here <@&5> <@6>';

test('/say cannot ping anyone', async () => {
  const sent = stubDiscord();
  const client = await startClient();
  await new SayCommand().run({
    client,
    channelId: '2',
    options: { message: EVERYTHING },
    write: vi.fn(),
  } as unknown as Parameters<SayCommand['run']>[0] & GuildCommandContext);

  const message = sent.find(({ path }) => path === '/channels/2/messages');
  expect(message?.body.content).toBe(EVERYTHING);
  expect(message?.body.allowed_mentions).toEqual({ parse: [], replied_user: false });
});

test('a welcome message pings only the new member', async () => {
  const sent = stubDiscord(({ path }) =>
    path === '/guilds/1' ? { body: { id: '1', name: 'Cloud', roles: [] } } : undefined,
  );
  const client = await startClient();
  saveWelcomeSettings(client.db, { guildId: '1', channelId: '2', message: `{user} ${EVERYTHING}` });
  await sendWelcome(client, { id: '7', guildId: '1', username: 'sky' });

  const message = sent.find(({ path }) => path === '/channels/2/messages');
  expect(message?.body.allowed_mentions).toEqual({ users: ['7'] });
});
