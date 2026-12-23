import type { GuildCommandContext, InteractionGuildMember, User } from 'seyfert';
import { UserError } from './errors.js';
import { isAbove, type Rank, topRole } from './permissions.js';

interface Party {
  id: string;
  topRole: Rank;
}

export interface HierarchyCheck {
  ownerId: string;
  moderator: Party;
  bot: Party;
  /** `topRole` is missing when the target is not in the server. */
  target: { id: string; topRole?: Rank };
}

export function hierarchyProblem({ ownerId, moderator, bot, target }: HierarchyCheck) {
  if (target.id === moderator.id) return "You can't do that to yourself.";
  if (target.id === bot.id) return "I can't do that to myself.";
  if (target.id === ownerId) return "The server owner can't be moderated.";
  if (!target.topRole) return undefined;
  if (moderator.id !== ownerId && !isAbove(moderator.topRole, target.topRole))
    return 'Pick someone whose top role is below yours.';
  if (!isAbove(bot.topRole, target.topRole))
    return 'Their top role is not below mine. Move my role higher and try again.';
  return undefined;
}

export type Target = InteractionGuildMember | User;

export function isMember(target: Target): target is InteractionGuildMember {
  return 'guildId' in target;
}

export function requireMember(target: Target): InteractionGuildMember {
  if (!isMember(target)) throw new UserError("That user isn't in this server.");
  return target;
}

export async function requireModeratable(ctx: GuildCommandContext, target: Target) {
  const [guild, me] = await Promise.all([ctx.guild(), ctx.me()]);
  const problem = hierarchyProblem({
    ownerId: guild.ownerId,
    moderator: { id: ctx.author.id, topRole: await topRole(ctx.guildId, ctx.member) },
    bot: { id: me.id, topRole: await topRole(ctx.guildId, me) },
    target: {
      id: target.id,
      topRole: isMember(target) ? await topRole(ctx.guildId, target) : undefined,
    },
  });
  if (problem) throw new UserError(problem);
}
