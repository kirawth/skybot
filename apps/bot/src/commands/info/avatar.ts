import { Command, createUserOption, Declare, type GuildCommandContext, Options } from 'seyfert';

const options = {
  user: createUserOption({ description: 'Whose avatar (default: yours)' }),
};

@Declare({
  name: 'avatar',
  description: "Show someone's avatar",
  contexts: ['Guild'],
  props: { category: 'Info' },
})
@Options(options)
export default class AvatarCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    const user = ctx.options.user ?? ctx.member;
    await ctx.write({ content: user.avatarURL({ size: 1024 }) });
  }
}
