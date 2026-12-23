import { Command, type CommandContext, Declare } from 'seyfert';

@Declare({
  name: 'ping',
  description: "Check the bot's connection to Discord",
  contexts: ['Guild'],
  props: { category: 'Info' },
})
export default class PingCommand extends Command {
  override async run(ctx: CommandContext) {
    await ctx.write({ content: `Pong. ${Math.round(ctx.client.latency)} ms to Discord.` });
  }
}
