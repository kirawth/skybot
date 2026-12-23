import { Command, createUserOption, Declare, type GuildCommandContext, Options } from 'seyfert';
import { UserError } from '../../lib/errors.js';
import { requireMember, requireModeratable } from '../../lib/hierarchy.js';
import { auditReason, finishCase, reasonOption } from '../../services/moderation.js';

const options = {
  user: createUserOption({ description: 'Whose timeout to remove', required: true }),
  reason: reasonOption,
};

@Declare({
  name: 'untimeout',
  description: "End a member's timeout early",
  contexts: ['Guild'],
  defaultMemberPermissions: ['ModerateMembers'],
  botPermissions: ['ModerateMembers'],
  props: { category: 'Moderation' },
})
@Options(options)
export default class UntimeoutCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    const { reason } = ctx.options;
    const member = requireMember(ctx.options.user);
    await requireModeratable(ctx, member);
    if (!member.hasTimeout) throw new UserError("That member isn't timed out.");

    await ctx.client.members.timeout(ctx.guildId, member.id, null, auditReason(ctx, reason));
    await finishCase(ctx, member, { type: 'untimeout', reason });
  }
}
