import { getLogChannel } from '@skybot/database';
import { card, truncate } from '@skybot/ui';
import type { Message, UsingClient } from 'seyfert';

const MAX_QUOTE = 1500;

export async function sendLog(
  client: UsingClient,
  guildId: string,
  title: string,
  ...sections: string[]
) {
  const channelId = getLogChannel(client.db, guildId);
  if (!channelId) return;
  try {
    await client.messages.write(channelId, card(title, ...sections));
  } catch (error) {
    // The action being logged has already happened, so a broken log channel must not fail it.
    client.logger.warn(`Could not write to log channel ${channelId}`, error);
  }
}

/** Quotes a member's text so it can't pass for part of the log entry. */
export function quote(label: string, content: string | undefined): string {
  if (content === undefined) return `${label}: unavailable, the message was too old.`;
  if (!content) return `${label}: no text.`;
  return `${label}:\n>>> ${truncate(content, MAX_QUOTE)}`;
}

export function describeAuthor(message: Pick<Message, 'author'>): string {
  return `Author: <@${message.author.id}> (${message.author.username})`;
}
