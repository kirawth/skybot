import {
  closeTicketByChannel,
  type Db,
  findOpenTicket,
  findTicketByChannel,
  getTicketSettings,
  releaseTicket,
  reserveTicket,
  setTicketChannel,
  type Ticket,
  type TicketSettings,
} from '@skybot/database';
import { card } from '@skybot/ui';
import {
  ActionRow,
  Button,
  ButtonStyle,
  ChannelType,
  type GuildCommandContext,
  type GuildComponentContext,
  OverwriteType,
  PermissionFlagsBits,
  type UsingClient,
} from 'seyfert';
import { DiscordCode, isDiscordError, UserError } from '../lib/errors.js';
import { sendTranscript } from './transcript.js';

export const OPEN_BUTTON = 'ticket:open';
export const CLOSE_BUTTON = 'ticket:close';

export const PARTICIPANT_ACCESS = [
  'ViewChannel',
  'SendMessages',
  'ReadMessageHistory',
  'AttachFiles',
] as const;

const PARTICIPANT_BITS = PARTICIPANT_ACCESS.reduce(
  (bits, name) => bits | PermissionFlagsBits[name],
  0n,
);

export function requireTicketSettings(db: Db, guildId: string): TicketSettings {
  const settings = getTicketSettings(db, guildId);
  if (!settings) throw new UserError('Tickets are not set up. Ask an admin to run /ticket setup.');
  return settings;
}

export function requireTicket(db: Db, channelId: string): Ticket {
  const ticket = findTicketByChannel(db, channelId);
  if (!ticket) throw new UserError('Use this in an open ticket channel.');
  return ticket;
}

export function canClose(
  ticket: Pick<Ticket, 'openerId'>,
  { staffRoleId }: Pick<TicketSettings, 'staffRoleId'>,
  member: { id: string; roles: { keys: readonly string[] } },
): boolean {
  return member.id === ticket.openerId || member.roles.keys.includes(staffRoleId);
}

async function channelExists(client: UsingClient, channelId: string): Promise<boolean> {
  try {
    await client.channels.fetch(channelId, true);
    return true;
  } catch (error) {
    if (isDiscordError(error, DiscordCode.UnknownChannel)) return false;
    throw error;
  }
}

async function reserveOrExplain(client: UsingClient, guildId: string, openerId: string) {
  const reserved = reserveTicket(client.db, guildId, openerId);
  if (reserved) return reserved;

  const existing = findOpenTicket(client.db, guildId, openerId);
  if (existing && !existing.channelId) throw new UserError('Your ticket is already being opened.');
  if (existing?.channelId && (await channelExists(client, existing.channelId)))
    throw new UserError(`You already have an open ticket: <#${existing.channelId}>.`);

  // The channel was deleted while the bot was offline, so the delete event never arrived.
  if (existing?.channelId) closeTicketByChannel(client.db, existing.channelId);
  const retried = reserveTicket(client.db, guildId, openerId);
  if (!retried) throw new UserError('Your ticket is already being opened.');
  return retried;
}

function createTicketChannel(
  client: UsingClient,
  settings: TicketSettings,
  opener: { id: string; username: string },
) {
  const participant = (id: string, type: OverwriteType) => ({
    id,
    type,
    allow: PARTICIPANT_BITS.toString(),
  });
  return client.guilds.channels.create(
    settings.guildId,
    {
      name: `ticket-${opener.username}`,
      type: ChannelType.GuildText,
      parent_id: settings.categoryId,
      permission_overwrites: [
        {
          id: settings.guildId,
          type: OverwriteType.Role,
          deny: PermissionFlagsBits.ViewChannel.toString(),
        },
        participant(settings.staffRoleId, OverwriteType.Role),
        participant(opener.id, OverwriteType.Member),
        participant(client.botId, OverwriteType.Member),
      ],
    },
    `Ticket opened by ${opener.username}`,
  );
}

/** Opens a ticket and returns the ID of its channel. */
export async function openTicket(
  client: UsingClient,
  guildId: string,
  opener: { id: string; username: string },
): Promise<string> {
  const { db } = client;
  const settings = requireTicketSettings(db, guildId);
  const ticket = await reserveOrExplain(client, guildId, opener.id);

  let channelId: string;
  try {
    channelId = (await createTicketChannel(client, settings, opener)).id;
  } catch (error) {
    releaseTicket(db, ticket.id);
    if (isDiscordError(error, DiscordCode.InvalidFormBody))
      throw new UserError(
        'The ticket category is full, or the category or staff role was deleted. Ask an admin to run /ticket setup.',
      );
    throw error;
  }
  setTicketChannel(db, ticket.id, channelId);

  const message = card(
    `Ticket ${ticket.id}`,
    `<@${opener.id}>, describe what you need and <@&${settings.staffRoleId}> will reply here.`,
  );
  message.components[0]?.addComponents(
    new ActionRow<Button>().addComponents(
      new Button().setCustomId(CLOSE_BUTTON).setLabel('Close').setStyle(ButtonStyle.Secondary),
    ),
  );
  await client.messages.write(channelId, {
    ...message,
    allowed_mentions: { users: [opener.id], roles: [settings.staffRoleId] },
  });
  return channelId;
}

const closing = new Set<string>();

/** Sends the transcript, then deletes the channel. The channel stays if the transcript fails. */
export async function closeTicket(ctx: GuildCommandContext | GuildComponentContext<'Button'>) {
  const { client, channelId } = ctx;
  const ticket = requireTicket(client.db, channelId);
  const settings = requireTicketSettings(client.db, ctx.guildId);
  if (!canClose(ticket, settings, ctx.member))
    throw new UserError('Only the person who opened this ticket or the staff can close it.');
  if (closing.has(channelId)) throw new UserError('This ticket is already closing.');

  closing.add(channelId);
  try {
    await ctx.deferReply(true);
    if (settings.transcriptChannelId) {
      try {
        await sendTranscript(client, ticket, channelId, settings.transcriptChannelId, ctx.author);
      } catch (error) {
        client.logger.error(`Could not send the transcript of ticket ${ticket.id}`, error);
        throw new UserError(
          `I couldn't send the transcript to <#${settings.transcriptChannelId}>, so the ticket stays open. Check that channel and try again.`,
        );
      }
    }
    await ctx.editResponse({ content: 'Closing this ticket.' });
    await client.channels.delete(channelId, { reason: `Ticket closed by ${ctx.author.username}` });
    closeTicketByChannel(client.db, channelId);
  } finally {
    closing.delete(channelId);
  }
}
