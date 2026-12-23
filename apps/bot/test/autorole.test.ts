import { addAutorole } from '@skybot/database';
import type { GuildMember } from 'seyfert';
import { expect, test } from 'vitest';
import { autoroleProblem, handleJoin, handleScreening } from '../src/services/autorole.js';
import { startClient, stubDiscord } from './discord.js';

const base = {
  guildId: 'guild',
  role: { id: '1', position: 2, managed: false },
  botTopRole: { id: '9', position: 9 },
  adderTopRole: { id: '5', position: 5 },
};

test('accepts a plain role below everyone involved', () => {
  expect(autoroleProblem(base)).toBeUndefined();
});

test.each([
  ['@everyone', { id: 'guild', position: 0, managed: false }],
  ['a managed role', { id: '1', position: 2, managed: true }],
  ['a role above the bot', { id: '1', position: 10, managed: false }],
  ['a role above the person adding it', { id: '1', position: 6, managed: false }],
])('rejects %s', (_, role) => {
  expect(autoroleProblem({ ...base, role })).toBeDefined();
});

test('waits for membership screening, then gives the roles once', async () => {
  const sent = stubDiscord();
  const client = await startClient();
  addAutorole(client.db, 'guild', 'role');
  const given = () => sent.filter(({ path }) => path === '/guilds/guild/members/new/roles/role');
  const member = (pending: boolean) => ({ id: 'new', guildId: 'guild', pending }) as GuildMember;

  await handleJoin(client, member(true));
  await handleScreening(client, member(true));
  expect(given()).toHaveLength(0);

  await handleScreening(client, member(false));
  await handleScreening(client, member(false));
  expect(given()).toHaveLength(1);
});
