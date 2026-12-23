import { Command, createUserOption, Declare, type GuildCommandContext, Options } from 'seyfert';
import { DiscordCode, isDiscordError, UserError } from '../../lib/errors.js';
import { auditReason, finishCase, reasonOption } from '../../services/moderation.js';
import { expectRemoval } from '../../services/removals.js';

const options = {
  user: createUserOption({ description: 'Who to unban (paste their user ID)', required: true }),
  reason: reasonOption,
};

@Declare({
  name: 'unban',
  description: 'Lift a ban',
  contexts: ['Guild'],
  defaultMemberPermissions: ['BanMembers'],
  botPermissions: ['BanMembers'],
  props: { category: 'Moderation' },
})
@Options(options)
export default class UnbanCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    const { user, reason } = ctx.options;

    const settle = expectRemoval(ctx.guildId, user.id, 'unban');
    try {
      await ctx.client.bans.remove(ctx.guildId, user.id, auditReason(ctx, reason));
    } catch (error) {
      settle();
      if (isDiscordError(error, DiscordCode.UnknownBan))
        throw new UserError("That user isn't banned.");
      throw error;
    }
    await finishCase(ctx, user, { type: 'unban', reason });
  }
}
