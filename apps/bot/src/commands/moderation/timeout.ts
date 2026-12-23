import {
  Command,
  createStringOption,
  createUserOption,
  Declare,
  type GuildCommandContext,
  Options,
} from 'seyfert';
import { parseDuration } from '../../lib/duration.js';
import { UserError } from '../../lib/errors.js';
import { requireMember, requireModeratable } from '../../lib/hierarchy.js';
import { auditReason, finishCase, reasonOption } from '../../services/moderation.js';

const MAX_TIMEOUT = 28 * 86_400_000;

const options = {
  user: createUserOption({ description: 'Who to time out', required: true }),
  duration: createStringOption({
    description: 'How long, such as 10m, 2h or 1d (up to 28d)',
    required: true,
    max_length: 30,
  }),
  reason: reasonOption,
};

@Declare({
  name: 'timeout',
  description: 'Stop a member from talking for a while',
  contexts: ['Guild'],
  defaultMemberPermissions: ['ModerateMembers'],
  botPermissions: ['ModerateMembers'],
  props: { category: 'Moderation' },
})
@Options(options)
export default class TimeoutCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    const { reason } = ctx.options;
    const duration = parseDuration(ctx.options.duration);
    if (!duration || duration > MAX_TIMEOUT)
      throw new UserError('Use a duration between 1m and 28d, such as 10m, 2h or 1d.');

    const member = requireMember(ctx.options.user);
    await requireModeratable(ctx, member);

    const expiresAt = new Date(Date.now() + duration);
    await ctx.client.members.edit(
      ctx.guildId,
      member.id,
      { communication_disabled_until: expiresAt.toISOString() },
      auditReason(ctx, reason),
    );
    await finishCase(ctx, member, { type: 'timeout', reason, expiresAt });
  }
}
