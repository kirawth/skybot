import { GuildRole, type PermissionStrings, type UsingClient } from 'seyfert';
import { UserError } from './errors.js';

export type Rank = Pick<GuildRole, 'id' | 'position'>;

interface HasRoles {
  roles: { highest(): Promise<Rank | undefined> };
}

export function isAbove(first: Rank, second: Rank): boolean {
  return GuildRole.comparePositions(first, second) > 0;
}

/** The member's top role, or `@everyone` when they have none. */
export async function topRole(guildId: string, member: HasRoles): Promise<Rank> {
  return (await member.roles.highest()) ?? { id: guildId, position: 0 };
}

/** Throws when the bot can't post in a channel, so a bad setting is caught while it is being saved. */
export async function requireBotAccess(
  client: UsingClient,
  guildId: string,
  channelId: string,
  permissions: PermissionStrings,
) {
  const me = await client.members.fetch(guildId, client.botId);
  const granted = await client.channels.memberPermissions(channelId, me);
  const missing = permissions.filter((permission) => !granted.has([permission]));
  if (missing.length > 0)
    throw new UserError(
      `Give me these permissions in <#${channelId}> first: ${missing.join(', ')}.`,
    );
}
