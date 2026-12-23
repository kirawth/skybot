import { Command, createIntegerOption, Declare, type GuildCommandContext, Options } from 'seyfert';
import { auditReason } from '../../services/moderation.js';

// Discord's bulk delete rejects messages older than 14 days. The minute covers the request itself.
const MAX_AGE = 14 * 86_400_000 - 60_000;

const options = {
  amount: createIntegerOption({
    description: 'How many messages to delete (1 to 100)',
    required: true,
    min_value: 1,
    max_value: 100,
  }),
};

@Declare({
  name: 'purge',
  description: 'Delete the latest messages in this channel',
  contexts: ['Guild'],
  defaultMemberPermissions: ['ManageMessages'],
  botPermissions: ['ViewChannel', 'ManageMessages', 'ReadMessageHistory'],
  props: { category: 'Moderation' },
})
@Options(options)
export default class PurgeCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    await ctx.deferReply(true);

    const { client, channelId } = ctx;
    const messages = await client.messages.list(channelId, { limit: ctx.options.amount });
    const oldest = Date.now() - MAX_AGE;
    const [first, ...rest] = messages
      .filter((message) => (message.timestamp ?? 0) > oldest)
      .map((message) => message.id);
    const reason = auditReason(ctx, 'purge');

    // Bulk delete needs at least two messages.
    if (first && rest.length > 0) await client.messages.purge([first, ...rest], channelId, reason);
    else if (first) await client.messages.delete(first, channelId, reason);

    const deleted = first ? rest.length + 1 : 0;
    const skipped = messages.length - deleted;
    const summary = `Deleted ${deleted} ${deleted === 1 ? 'message' : 'messages'}.`;
    await ctx.editResponse({
      content: skipped
        ? `${summary} Skipped ${skipped} older than 14 days, which Discord doesn't let bots bulk delete.`
        : summary,
    });
  }
}
