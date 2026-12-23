import {
  Command,
  createIntegerOption,
  createUserOption,
  Declare,
  type GuildCommandContext,
  Options,
} from 'seyfert';
import { requireModeratable } from '../../lib/hierarchy.js';
import { auditReason, finishCase, reasonOption } from '../../services/moderation.js';
import { expectRemoval } from '../../services/removals.js';

const SECONDS_PER_DAY = 86_400;

const options = {
  user: createUserOption({ description: 'Who to ban', required: true }),
  reason: reasonOption,
  delete_days: createIntegerOption({
    description: 'Days of their messages to delete',
    min_value: 0,
    max_value: 7,
  }),
};

@Declare({
  name: 'ban',
  description: 'Ban a user from the server',
  contexts: ['Guild'],
  defaultMemberPermissions: ['BanMembers'],
  botPermissions: ['BanMembers'],
  props: { category: 'Moderation' },
})
@Options(options)
export default class BanCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    const { user, reason, delete_days: days = 0 } = ctx.options;
    await requireModeratable(ctx, user);

    const settle = expectRemoval(ctx.guildId, user.id, 'ban', 'leave');
    try {
      await ctx.client.bans.create(ctx.guildId, user.id, {
        reason: auditReason(ctx, reason),
        deleteMessageSeconds: days * SECONDS_PER_DAY,
      });
    } catch (error) {
      settle();
      throw error;
    }
    await finishCase(ctx, user, { type: 'ban', reason });
  }
}
