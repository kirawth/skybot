import { ComponentCommand, type GuildComponentContext } from 'seyfert';
import { OPEN_BUTTON, openTicket } from '../../services/tickets.js';

export default class OpenTicketButton extends ComponentCommand {
  override componentType = 'Button' as const;
  override customId = OPEN_BUTTON;

  override async run(ctx: GuildComponentContext<'Button'>) {
    await ctx.deferReply(true);
    const channelId = await openTicket(ctx.client, ctx.guildId, ctx.author);
    await ctx.editResponse({ content: `Your ticket is open: <#${channelId}>` });
  }
}
