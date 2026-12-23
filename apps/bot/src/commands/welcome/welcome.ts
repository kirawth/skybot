import { clearWelcomeSettings, saveWelcomeSettings } from '@skybot/database';
import { ephemeral } from '@skybot/ui';
import {
  ChannelType,
  Command,
  createChannelOption,
  createStringOption,
  Declare,
  type GuildCommandContext,
  Options,
  SubCommand,
} from 'seyfert';
import { UserError } from '../../lib/errors.js';
import { requireBotAccess } from '../../lib/permissions.js';
import { sendWelcome } from '../../services/welcome.js';

const setOptions = {
  channel: createChannelOption({
    description: 'Where to welcome new members',
    required: true,
    channel_types: [ChannelType.GuildText, ChannelType.GuildAnnouncement],
  }),
  message: createStringOption({
    description: 'The text. You can use {user}, {username}, {server} and {count}',
    required: true,
    max_length: 1500,
  }),
};

@Declare({ name: 'set', description: 'Choose the welcome channel and message' })
@Options(setOptions)
class SetWelcome extends SubCommand {
  override async run(ctx: GuildCommandContext<typeof setOptions>) {
    const { channel, message } = ctx.options;
    await requireBotAccess(ctx.client, ctx.guildId, channel.id, ['ViewChannel', 'SendMessages']);

    saveWelcomeSettings(ctx.client.db, { guildId: ctx.guildId, channelId: channel.id, message });
    await ctx.write(ephemeral(`New members will be welcomed in <#${channel.id}>.`));
  }
}

@Declare({ name: 'disable', description: 'Stop welcoming new members' })
class DisableWelcome extends SubCommand {
  override async run(ctx: GuildCommandContext) {
    if (!clearWelcomeSettings(ctx.client.db, ctx.guildId))
      throw new UserError('Welcome messages are already off.');
    await ctx.write(ephemeral('Welcome messages are off.'));
  }
}

@Declare({ name: 'test', description: 'Post the welcome message as if you had just joined' })
class TestWelcome extends SubCommand {
  override async run(ctx: GuildCommandContext) {
    const channelId = await sendWelcome(ctx.client, ctx.member);
    if (!channelId) throw new UserError('Set a message first with /welcome set.');
    await ctx.write(ephemeral(`Posted a test message in <#${channelId}>.`));
  }
}

@Declare({
  name: 'welcome',
  description: 'Welcome new members',
  contexts: ['Guild'],
  defaultMemberPermissions: ['ManageGuild'],
  props: { category: 'Welcome' },
})
@Options([SetWelcome, DisableWelcome, TestWelcome])
export default class WelcomeCommand extends Command {}
