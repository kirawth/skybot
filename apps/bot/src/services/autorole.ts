import { addPendingMember, listAutoroles, removePendingMember } from '@skybot/database';
import type { GuildMember, GuildRole, UsingClient } from 'seyfert';
import { isAbove, type Rank } from '../lib/permissions.js';

export const MAX_AUTOROLES = 5;

export interface AutoroleCheck {
  guildId: string;
  role: Pick<GuildRole, 'id' | 'position' | 'managed'>;
  botTopRole: Rank;
  /** The top role of whoever adds it, or undefined for the server owner. */
  adderTopRole?: Rank;
}

export function autoroleProblem({ guildId, role, botTopRole, adderTopRole }: AutoroleCheck) {
  if (role.id === guildId) return 'Everyone already has that role. Pick another one.';
  if (role.managed) return 'That role belongs to an integration, so nobody can hand it out.';
  if (!isAbove(botTopRole, role)) return 'That role is not below mine. Move my role higher first.';
  if (adderTopRole && !isAbove(adderTopRole, role)) return 'Pick a role below your own top role.';
  return undefined;
}

async function giveAutoroles(client: UsingClient, member: GuildMember) {
  for (const roleId of listAutoroles(client.db, member.guildId)) {
    try {
      await client.members.addRole(member.guildId, member.id, roleId, 'Autorole');
    } catch (error) {
      // One deleted or out-of-reach role should not keep the member from getting the others.
      client.logger.warn(`Could not give autorole ${roleId} in server ${member.guildId}`, error);
    }
  }
}

export async function handleJoin(client: UsingClient, member: GuildMember) {
  if (!member.pending) return giveAutoroles(client, member);
  addPendingMember(client.db, member.guildId, member.id);
}

export async function handleScreening(client: UsingClient, member: GuildMember) {
  if (member.pending) return;
  if (removePendingMember(client.db, member.guildId, member.id))
    await giveAutoroles(client, member);
}
