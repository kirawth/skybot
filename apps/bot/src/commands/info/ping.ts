import { Command, type CommandContext, Declare } from 'seyfert';

@Declare({
  name: 'ping',
  description: "Check the bot's connection to Discord",
  contexts: ['Guild'],
  props: { category: 'Info' },
})
export default class PingCommand extends Command {
  override async run(ctx: CommandContext) {
    const { latency } = ctx.client;
    // There is nothing to report until Discord has answered the first heartbeat.
    await ctx.write({
      content: Number.isFinite(latency) ? `Pong. ${Math.round(latency)} ms to Discord.` : 'Pong.',
    });
  }
}
