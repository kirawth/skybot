import { ComponentCommand, type GuildComponentContext } from 'seyfert';
import { CLOSE_BUTTON, closeTicket } from '../../services/tickets.js';

export default class CloseTicketButton extends ComponentCommand {
  override componentType = 'Button' as const;
  override customId = CLOSE_BUTTON;

  override run(ctx: GuildComponentContext<'Button'>) {
    return closeTicket(ctx);
  }
}
