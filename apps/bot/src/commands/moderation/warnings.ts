import { findWarning, listWarnings, removeWarning } from '@skybot/database';
import { card, ephemeral, timestamp, truncate } from '@skybot/ui';
import {
  Command,
  createIntegerOption,
  createUserOption,
  Declare,
  type GuildCommandContext,
  Options,
  SubCommand,
} from 'seyfert';
import { UserError } from '../../lib/errors.js';

const SHOWN = 15;

const listOptions = {
  user: createUserOption({ description: 'Whose warnings to show', required: true }),
};

@Declare({ name: 'list', description: "Show a member's warnings" })
@Options(listOptions)
class ListWarnings extends SubCommand {
  override async run(ctx: GuildCommandContext<typeof listOptions>) {
    const { user } = ctx.options;
    const warnings = listWarnings(ctx.client.db, ctx.guildId, user.id);
    if (warnings.length === 0) return ctx.write(ephemeral(`${user.username} has no warnings.`));

    const lines = warnings
      .slice(0, SHOWN)
      .map(
        (warning) =>
          `Case ${warning.number}, ${timestamp(warning.createdAt)} by <@${warning.moderatorId}>: ${truncate(warning.reason ?? 'no reason given', 150)}`,
      );
    if (warnings.length > SHOWN) lines.push(`Showing the latest ${SHOWN} of ${warnings.length}.`);
    await ctx.write(card(`Warnings for ${user.username}`, lines.join('\n')));
  }
}

const removeOptions = {
  case: createIntegerOption({
    description: 'The case number of the warning',
    required: true,
    min_value: 1,
  }),
};

@Declare({ name: 'remove', description: 'Remove a warning' })
@Options(removeOptions)
class RemoveWarning extends SubCommand {
  override async run(ctx: GuildCommandContext<typeof removeOptions>) {
    const { db } = ctx.client;
    const warning = findWarning(db, ctx.guildId, ctx.options.case);
    if (!warning) throw new UserError('No warning has that case number. Check /warnings list.');
    if (warning.targetId === ctx.author.id)
      throw new UserError("You can't remove your own warning. Ask another moderator.");

    removeWarning(db, warning.id);
    await ctx.write({ content: `Removed warning ${warning.number} from <@${warning.targetId}>.` });
  }
}

@Declare({
  name: 'warnings',
  description: 'See and remove warnings',
  contexts: ['Guild'],
  defaultMemberPermissions: ['ModerateMembers'],
  props: { category: 'Moderation' },
})
@Options([ListWarnings, RemoveWarning])
export default class WarningsCommand extends Command {}
