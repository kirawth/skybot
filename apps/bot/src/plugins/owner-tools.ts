import type { Config } from '@skybot/config';
import { defineMode } from 'byaku';
import { byakuPlugin } from 'byaku/plugin';
import type { AnySeyfertPlugin } from 'seyfert';
import { shutdown } from '../lib/shutdown.js';

// Long enough for byaku to send the reply, which it does after the mode returns.
const REPLY_TIME = 1_000;

const servers = defineMode({
  name: 'servers',
  description: 'List the servers the bot is in',
  async run({ client }) {
    const guilds = (await client.cache.guilds?.values()) ?? [];
    return guilds.map((guild) => `${guild.id}  ${guild.name}`).join('\n') || 'No servers.';
  },
});

const stop = defineMode({
  name: 'shutdown',
  description: 'Shut the bot down cleanly',
  rerunnable: false,
  run({ client }) {
    setTimeout(() => shutdown(client), REPLY_TIME);
    return 'Shutting down.';
  },
});

/** byaku runs code on the host, so without owners it is not even loaded. */
export function ownerTools(config: Config): AnySeyfertPlugin[] {
  if (config.ownerIds.length === 0) return [];
  return [
    byakuPlugin({
      owners: config.ownerIds,
      prefixes: ['?by', '?byaku'],
      slash: true,
      secrets: [config.token, config.databasePath, config.ownerIds.join(','), config.devGuildId],
      modes: [servers, stop],
      // Only OWNER_IDS counts. byaku would otherwise also let in the application's owner and team.
      advanced: { includeAppOwners: false },
    }),
  ];
}
