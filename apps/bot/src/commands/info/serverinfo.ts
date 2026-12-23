import { card, timestamp } from '@skybot/ui';
import { Command, Declare, type GuildCommandContext } from 'seyfert';
import { memberCount } from '../../services/welcome.js';

@Declare({
  name: 'serverinfo',
  description: 'Show details about this server',
  contexts: ['Guild'],
  props: { category: 'Info' },
})
export default class ServerInfoCommand extends Command {
  override async run(ctx: GuildCommandContext) {
    const guild = await ctx.guild();
    const [members, channels, roles] = await Promise.all([
      memberCount(ctx.client, ctx.guildId),
      guild.channels.list(),
      guild.roles.list(),
    ]);
    const lines = [
      `Owner: <@${guild.ownerId}>`,
      `Created: ${timestamp(guild.createdAt)}`,
      `Members: ${members}`,
      `Channels: ${channels.length}`,
      `Roles: ${roles.length}`,
      `ID: ${guild.id}`,
    ];
    await ctx.write(card(guild.name, lines.join('\n')));
  }
}
