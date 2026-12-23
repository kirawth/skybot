import { saveTicketSettings } from '@skybot/database';
import { card, ephemeral } from '@skybot/ui';
import {
  ActionRow,
  Button,
  ButtonStyle,
  ChannelType,
  Command,
  createChannelOption,
  createRoleOption,
  createUserOption,
  Declare,
  type GuildCommandContext,
  Options,
  OverwriteType,
  SubCommand,
} from 'seyfert';
import { UserError } from '../../lib/errors.js';
import { requireBotAccess } from '../../lib/permissions.js';
import {
  closeTicket,
  OPEN_BUTTON,
  PARTICIPANT_ACCESS,
  requireTicket,
  requireTicketSettings,
} from '../../services/tickets.js';

const setupOptions = {
  category: createChannelOption({
    description: 'The category for new ticket channels',
    required: true,
    channel_types: [ChannelType.GuildCategory],
  }),
  staff: createRoleOption({ description: 'The role that answers tickets', required: true }),
  transcripts: createChannelOption({
    description: 'Where to send a transcript when a ticket closes',
    channel_types: [ChannelType.GuildText],
  }),
};

@Declare({
  name: 'setup',
  description: 'Choose where tickets go and who answers them',
  defaultMemberPermissions: ['ManageGuild'],
  botPermissions: ['ManageChannels', 'ManageRoles', ...PARTICIPANT_ACCESS],
})
@Options(setupOptions)
class SetupTickets extends SubCommand {
  override async run(ctx: GuildCommandContext<typeof setupOptions>) {
    const { category, staff, transcripts } = ctx.options;
    // Everyone holds this role, so choosing it would open every ticket to the whole server.
    if (staff.id === ctx.guildId) throw new UserError('Pick a staff role other than @everyone.');
    if (transcripts)
      await requireBotAccess(ctx.client, ctx.guildId, transcripts.id, [
        'ViewChannel',
        'SendMessages',
        'AttachFiles',
      ]);

    saveTicketSettings(ctx.client.db, {
      guildId: ctx.guildId,
      categoryId: category.id,
      staffRoleId: staff.id,
      transcriptChannelId: transcripts?.id ?? null,
    });
    await ctx.write(
      ephemeral('Tickets are set up. Post the Open ticket button with /ticket panel.'),
    );
  }
}

@Declare({
  name: 'panel',
  description: 'Post the Open ticket button in this channel',
  defaultMemberPermissions: ['ManageGuild'],
  botPermissions: ['ViewChannel', 'SendMessages'],
})
class PostPanel extends SubCommand {
  override async run(ctx: GuildCommandContext) {
    requireTicketSettings(ctx.client.db, ctx.guildId);

    const message = card('Need help?', 'Open a ticket to talk to the staff in a private channel.');
    message.components[0]?.addComponents(
      new ActionRow<Button>().addComponents(
        new Button().setCustomId(OPEN_BUTTON).setLabel('Open ticket').setStyle(ButtonStyle.Primary),
      ),
    );
    await ctx.client.messages.write(ctx.channelId, message);
    await ctx.write(ephemeral('Panel posted.'));
  }
}

function requireStaff(ctx: GuildCommandContext) {
  const ticket = requireTicket(ctx.client.db, ctx.channelId);
  const { staffRoleId } = requireTicketSettings(ctx.client.db, ctx.guildId);
  if (!ctx.member.roles.keys.includes(staffRoleId))
    throw new UserError('Only the ticket staff can do that.');
  return ticket;
}

const memberOptions = {
  user: createUserOption({ description: 'The member', required: true }),
};

@Declare({
  name: 'add',
  description: 'Let a member into this ticket',
  botPermissions: ['ManageRoles'],
})
@Options(memberOptions)
class AddToTicket extends SubCommand {
  override async run(ctx: GuildCommandContext<typeof memberOptions>) {
    requireStaff(ctx);
    const { user } = ctx.options;
    await ctx.client.channels.editOverwrite(
      ctx.channelId,
      user.id,
      { type: OverwriteType.Member, allow: [...PARTICIPANT_ACCESS] },
      { guildId: ctx.guildId, reason: `Added by ${ctx.author.username}` },
    );
    await ctx.write({ content: `Added <@${user.id}> to this ticket.` });
  }
}

@Declare({
  name: 'remove',
  description: 'Take a member out of this ticket',
  botPermissions: ['ManageRoles'],
})
@Options(memberOptions)
class RemoveFromTicket extends SubCommand {
  override async run(ctx: GuildCommandContext<typeof memberOptions>) {
    const ticket = requireStaff(ctx);
    const { user } = ctx.options;
    if (user.id === ticket.openerId || user.id === ctx.client.botId)
      throw new UserError("You can't remove the person who opened the ticket, or me.");

    await ctx.client.channels.deleteOverwrite(ctx.channelId, user.id, {
      guildId: ctx.guildId,
      reason: `Removed by ${ctx.author.username}`,
    });
    await ctx.write({ content: `Removed <@${user.id}> from this ticket.` });
  }
}

@Declare({
  name: 'close',
  description: 'Close this ticket',
  botPermissions: ['ManageChannels'],
})
class CloseTicket extends SubCommand {
  override run(ctx: GuildCommandContext) {
    return closeTicket(ctx);
  }
}

@Declare({
  name: 'ticket',
  description: 'Private support channels',
  contexts: ['Guild'],
  props: { category: 'Tickets' },
})
@Options([SetupTickets, PostPanel, AddToTicket, RemoveFromTicket, CloseTicket])
export default class TicketCommand extends Command {}
