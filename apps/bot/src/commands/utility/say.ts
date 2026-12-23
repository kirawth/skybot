import { ephemeral } from '@skybot/ui';
import { Command, createStringOption, Declare, type GuildCommandContext, Options } from 'seyfert';

const options = {
  message: createStringOption({ description: 'What to say', required: true, max_length: 2000 }),
};

@Declare({
  name: 'say',
  description: 'Say something as the bot in this channel',
  contexts: ['Guild'],
  defaultMemberPermissions: ['ManageMessages'],
  botPermissions: ['ViewChannel', 'SendMessages'],
  props: { category: 'Utility' },
})
@Options(options)
export default class SayCommand extends Command {
  override async run(ctx: GuildCommandContext<typeof options>) {
    await ctx.client.messages.write(ctx.channelId, { content: ctx.options.message });
    await ctx.write(ephemeral('Sent.'));
  }
}
