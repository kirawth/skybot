import { expect, test } from 'vitest';
import { loadConfig } from '../src/index.js';

const DISCORD_TOKEN = 'a.b.c';

test('treats empty values as unset', () => {
  const config = loadConfig({ DISCORD_TOKEN, OWNER_IDS: '', DATABASE_PATH: '', DEV_GUILD_ID: '' });
  expect(config).toEqual({
    token: DISCORD_TOKEN,
    ownerIds: [],
    databasePath: './data/skybot.db',
    devGuildId: undefined,
  });
});

test('splits owner IDs on commas', () => {
  const OWNER_IDS = '100000000000000001, 100000000000000002,';
  expect(loadConfig({ DISCORD_TOKEN, OWNER_IDS }).ownerIds).toEqual([
    '100000000000000001',
    '100000000000000002',
  ]);
});

test('reports every problem at once', () => {
  expect(() => loadConfig({ OWNER_IDS: 'me', DEV_GUILD_ID: 'here' })).toThrow(
    /DISCORD_TOKEN.*OWNER_IDS.*DEV_GUILD_ID/s,
  );
});
