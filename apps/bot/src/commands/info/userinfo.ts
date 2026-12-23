import { card, timestamp } from '@skybot/ui';
import { Command, createUserOption, Declare, type GuildCommandContext, Options } from 'seyfert';
import { isMember } from '../../lib/hierarchy.js';

const MAX_ROLES = 20;

const options = {
  user: createUserOption({ description: 'Who to look up (default: you)' }),
};

@Declare({
  name: 'userinfo',
  description: 'Show details about a user',
  contexts: ['Guild'],
  props: { category: 'Info' },
})
@Options(options)
export default class UserInfoCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    const target = ctx.options.user ?? ctx.member;
    const lines = [
      `Mention: <@${target.id}>`,
      `ID: ${target.id}`,
      `Account created: ${timestamp(target.createdAt)}`,
    ];
    if (isMember(target)) {
      if (target.joinedTimestamp)
        lines.push(`Joined: ${timestamp(new Date(target.joinedTimestamp))}`);
      const roles = target.roles.keys.filter((id) => id !== ctx.guildId);
      const shown = roles.slice(0, MAX_ROLES).map((id) => `<@&${id}>`);
      if (roles.length > MAX_ROLES) shown.push(`and ${roles.length - MAX_ROLES} more`);
      lines.push(`Roles: ${shown.join(', ') || 'none'}`);
    }
    if (target.bot) lines.push('This is a bot.');
    await ctx.write(card(target.username, lines.join('\n')));
  }
}
