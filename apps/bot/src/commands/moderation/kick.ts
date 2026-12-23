import { Command, createUserOption, Declare, type GuildCommandContext, Options } from 'seyfert';
import { requireMember, requireModeratable } from '../../lib/hierarchy.js';
import { auditReason, finishCase, reasonOption } from '../../services/moderation.js';
import { expectRemoval } from '../../services/removals.js';

const options = {
  user: createUserOption({ description: 'Who to kick', required: true }),
  reason: reasonOption,
};

@Declare({
  name: 'kick',
  description: 'Kick a member from the server',
  contexts: ['Guild'],
  defaultMemberPermissions: ['KickMembers'],
  botPermissions: ['KickMembers'],
  props: { category: 'Moderation' },
})
@Options(options)
export default class KickCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    const { reason } = ctx.options;
    const member = requireMember(ctx.options.user);
    await requireModeratable(ctx, member);

    const settle = expectRemoval(ctx.guildId, member.id, 'leave');
    try {
      await ctx.client.members.kick(ctx.guildId, member.id, auditReason(ctx, reason));
    } catch (error) {
      settle();
      throw error;
    }
    await finishCase(ctx, member, { type: 'kick', reason });
  }
}
