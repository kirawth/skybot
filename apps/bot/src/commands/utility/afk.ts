import { setAfk } from '@skybot/database';
import { ephemeral } from '@skybot/ui';
import { Command, createStringOption, Declare, type GuildCommandContext, Options } from 'seyfert';

const options = {
  status: createStringOption({
    description: 'What people see when they mention you',
    max_length: 200,
  }),
};

@Declare({
  name: 'afk',
  description: 'Tell people you are away until your next message',
  contexts: ['Guild'],
  props: { category: 'Utility' },
})
@Options(options)
export default class AfkCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    setAfk(ctx.client.db, ctx.guildId, ctx.author.id, ctx.options.status ?? 'Away');
    await ctx.write(ephemeral('You are AFK. Your next message here clears it.'));
  }
}
