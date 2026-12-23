import { getWelcomeSettings } from '@skybot/database';
import { truncate } from '@skybot/ui';
import type { GuildMember, UsingClient } from 'seyfert';

const MAX_MESSAGE = 2000;

export interface WelcomeValues {
  user: string;
  username: string;
  server: string;
  count: string;
}

export function renderWelcome(template: string, values: WelcomeValues): string {
  // One pass, so a member called "{server}" can't smuggle in another placeholder.
  const text = template.replace(
    /\{(user|username|server|count)\}/g,
    (_, name: keyof WelcomeValues) => values[name],
  );
  return truncate(text, MAX_MESSAGE);
}

/** Returns the channel it posted in, or undefined when welcome messages are off. */
export async function sendWelcome(
  client: UsingClient,
  member: Pick<GuildMember, 'id' | 'guildId' | 'username'>,
): Promise<string | undefined> {
  const settings = getWelcomeSettings(client.db, member.guildId);
  if (!settings) return undefined;

  const guild = await client.guilds.fetch(member.guildId);
  await client.messages.write(settings.channelId, {
    content: renderWelcome(settings.message, {
      user: `<@${member.id}>`,
      username: member.username,
      server: guild.name,
      count: String(await memberCount(client, member.guildId)),
    }),
    allowed_mentions: { users: [member.id] },
  });
  return settings.channelId;
}

/** Kept current by the cache, because Discord only sends the exact count on connect. */
export async function memberCount(client: UsingClient, guildId: string): Promise<number> {
  const guild = await client.cache.guilds?.raw(guildId);
  return guild?.member_count ?? 0;
}
