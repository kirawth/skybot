import { clearLogChannel, getLogChannel, setLogChannel } from '@skybot/database';
import { ephemeral } from '@skybot/ui';
import {
  ChannelType,
  Command,
  createChannelOption,
  Declare,
  Group,
  Groups,
  type GuildCommandContext,
  Options,
  SubCommand,
} from 'seyfert';
import { UserError } from '../../lib/errors.js';
import { requireBotAccess } from '../../lib/permissions.js';

const setOptions = {
  channel: createChannelOption({
    description: 'Where to post log entries',
    required: true,
    channel_types: [ChannelType.GuildText],
  }),
};

@Declare({ name: 'channel', description: 'Choose the log channel' })
@Group('set')
@Options(setOptions)
class SetLogChannel extends SubCommand {
  override async run(ctx: GuildCommandContext<typeof setOptions>) {
    const channelId = ctx.options.channel.id;
    await requireBotAccess(ctx.client, ctx.guildId, channelId, ['ViewChannel', 'SendMessages']);
    setLogChannel(ctx.client.db, ctx.guildId, channelId);
    await ctx.write(ephemeral(`Logging to <#${channelId}>.`));
  }
}

@Declare({ name: 'disable', description: 'Turn logging off' })
class DisableLogs extends SubCommand {
  override async run(ctx: GuildCommandContext) {
    if (!clearLogChannel(ctx.client.db, ctx.guildId))
      throw new UserError('Logging is already off.');
    await ctx.write(ephemeral('Logging is off.'));
  }
}

@Declare({ name: 'status', description: 'Show the current log channel' })
class LogStatus extends SubCommand {
  override async run(ctx: GuildCommandContext) {
    const channelId = getLogChannel(ctx.client.db, ctx.guildId);
    await ctx.write(
      ephemeral(
        channelId
          ? `Logging to <#${channelId}>.`
          : 'Logging is off. Turn it on with /logs set channel.',
      ),
    );
  }
}

@Declare({
  name: 'logs',
  description: 'Log what happens in the server',
  contexts: ['Guild'],
  defaultMemberPermissions: ['ManageGuild'],
  props: { category: 'Logging' },
})
@Groups({ set: { defaultDescription: 'Change the log settings' } })
@Options([SetLogChannel, DisableLogs, LogStatus])
export default class LogsCommand extends Command {}
