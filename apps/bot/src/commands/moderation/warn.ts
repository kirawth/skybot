import { Command, createUserOption, Declare, type GuildCommandContext, Options } from 'seyfert';
import { requireMember, requireModeratable } from '../../lib/hierarchy.js';
import { finishCase, reasonOption } from '../../services/moderation.js';

const options = {
  user: createUserOption({ description: 'Who to warn', required: true }),
  reason: reasonOption,
};

@Declare({
  name: 'warn',
  description: 'Warn a member',
  contexts: ['Guild'],
  defaultMemberPermissions: ['ModerateMembers'],
  props: { category: 'Moderation' },
})
@Options(options)
export default class WarnCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    const member = requireMember(ctx.options.user);
    await requireModeratable(ctx, member);
    await finishCase(ctx, member, { type: 'warn', reason: ctx.options.reason });
  }
}
