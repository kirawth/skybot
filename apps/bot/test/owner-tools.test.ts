import { afterEach, expect, test, vi } from 'vitest';
import { BOT_ID, startClient, stubDiscord } from './discord.js';

const OWNER = '100000000000000001';
const APP_OWNER = '100000000000000002';
const STRANGER = '100000000000000003';

const ran = vi.fn();
vi.stubGlobal('ownerToolRan', ran);
afterEach(() => ran.mockClear());

async function setUp(OWNER_IDS: string) {
  const sent = stubDiscord(({ path }) =>
    path.startsWith('/applications/')
      ? { body: { id: BOT_ID, owner: { id: APP_OWNER } } }
      : undefined,
  );
  const client = await startClient({ OWNER_IDS });
  const receive = async (t: string, d: object) => {
    await client.gateway.options.handlePayload(0, { op: 0, s: 1, t, d } as never);
    // byaku runs code without holding up the gateway, so give it time to finish.
    await new Promise((resolve) => setTimeout(resolve, 150));
  };
  const say = (userId: string, content: string) =>
    receive('MESSAGE_CREATE', {
      id: '50',
      channel_id: '51',
      guild_id: '52',
      content,
      author: { id: userId, username: 'someone' },
      mentions: [],
      attachments: [],
      embeds: [],
      timestamp: new Date().toISOString(),
    });
  const slash = (userId: string) =>
    receive('INTERACTION_CREATE', {
      id: '60',
      application_id: BOT_ID,
      token: 'interaction',
      type: 2,
      version: 1,
      app_permissions: '0',
      entitlements: [],
      channel_id: '51',
      user: { id: userId, username: 'someone' },
      data: { id: '61', name: 'byaku', type: 1, options: [] },
    });
  const reply = () => sent.find(({ path }) => path.startsWith('/interactions/'))?.body;
  return { client, sent, say, slash, reply };
}

const CODE = 'globalThis.ownerToolRan()';

test.each(['?by', `<@${BOT_ID}> by`])('an owner can run code with "%s"', async (trigger) => {
  const { say } = await setUp(OWNER);
  await say(OWNER, `${trigger} ${CODE}`);
  expect(ran).toHaveBeenCalledOnce();
});

test.each([
  ['a stranger', STRANGER],
  ["the application's owner when not listed", APP_OWNER],
])('ignores messages from %s', async (_, userId) => {
  const { say, sent } = await setUp(OWNER);
  await say(userId, `?by ${CODE}`);
  await say(userId, `<@${BOT_ID}> by sh whoami`);
  expect(ran).not.toHaveBeenCalled();
  expect(sent.filter(({ path }) => path.endsWith('/messages'))).toHaveLength(0);
});

test('/byaku opens the code form for an owner and refuses everyone else', async () => {
  const owner = await setUp(OWNER);
  await owner.slash(OWNER);
  expect(owner.reply()?.type).toBe(9);

  for (const userId of [STRANGER, APP_OWNER]) {
    const other = await setUp(OWNER);
    await other.slash(userId);
    expect(other.reply()).toMatchObject({ type: 4, data: { flags: 64 } });
  }
});

test('nothing is loaded when OWNER_IDS is empty', async () => {
  const { client, say } = await setUp('');
  await say(APP_OWNER, `?by ${CODE}`);
  await say(OWNER, `<@${BOT_ID}> by ${CODE}`);
  expect(ran).not.toHaveBeenCalled();
  expect(client.commands.values.map((command) => command.name)).not.toContain('byaku');
});

test('never prints the token or the configured values', async () => {
  const { client, say, sent } = await setUp(OWNER);
  await say(OWNER, '?by --unsafe [client.rest.options.token, "./data/skybot.db"]');
  const output = JSON.stringify(sent.filter(({ path }) => path.endsWith('/messages')));
  expect(output).toContain('[redacted]');
  expect(output).not.toContain(client.rest.options.token);
  expect(output).not.toContain('skybot.db');
});
