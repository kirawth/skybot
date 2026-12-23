import { ACCENT_COLOR, ephemeral } from '@skybot/ui';
import {
  ChannelType,
  Command,
  createChannelOption,
  createStringOption,
  Declare,
  Embed,
  type GuildCommandContext,
  Options,
  type PermissionStrings,
} from 'seyfert';
import { UserError } from '../../lib/errors.js';
import { requireBotAccess } from '../../lib/permissions.js';

const NEEDED: PermissionStrings = ['ViewChannel', 'SendMessages', 'EmbedLinks'];

const options = {
  title: createStringOption({ description: 'The title', required: true, max_length: 256 }),
  description: createStringOption({
    description: 'The text. Write \\n for a new line',
    required: true,
    max_length: 4000,
  }),
  colour: createStringOption({
    description: 'A hex colour, such as #4a7fa5',
    min_length: 6,
    max_length: 7,
  }),
  channel: createChannelOption({
    description: 'Where to post it (default: here)',
    channel_types: [ChannelType.GuildText, ChannelType.GuildAnnouncement],
  }),
};

export function parseColour(input: string): number {
  const hex = /^#?([\da-f]{6})$/i.exec(input)?.[1];
  if (!hex) throw new UserError('Write the colour as six hex digits, such as #4a7fa5.');
  return Number.parseInt(hex, 16);
}

@Declare({
  name: 'embed',
  description: 'Post an embed',
  contexts: ['Guild'],
  defaultMemberPermissions: ['ManageMessages'],
  props: { category: 'Utility' },
})
@Options(options)
export default class EmbedCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    const { title, description, colour, channel } = ctx.options;
    const color = colour ? parseColour(colour) : ACCENT_COLOR;

    // Both sets are worked out by Discord for this member, including channel overwrites.
    const memberPermissions = channel?.permissions ?? ctx.member.permissions;
    if (!memberPermissions.has(NEEDED))
      throw new UserError("You can't post embeds in that channel. Pick one where you can.");
    const channelId = channel?.id ?? ctx.channelId;
    await requireBotAccess(ctx.client, ctx.guildId, channelId, NEEDED);

    const embed = new Embed()
      .setTitle(title)
      .setDescription(description.replaceAll('\\n', '\n'))
      .setColor(color);
    await ctx.client.messages.write(channelId, { embeds: [embed] });
    await ctx.write(ephemeral(`Posted in <#${channelId}>.`));
  }
}
