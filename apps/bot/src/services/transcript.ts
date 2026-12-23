import type { Ticket } from '@skybot/database';
import { AttachmentBuilder, type Message, type User, type UsingClient } from 'seyfert';

const PAGE = 100;

async function fetchHistory(client: UsingClient, channelId: string): Promise<Message[]> {
  const messages: Message[] = [];
  let before: string | undefined;
  while (true) {
    const page = await client.messages.list(channelId, { limit: PAGE, before });
    messages.push(...page);
    before = page.at(-1)?.id;
    if (page.length < PAGE) return messages.reverse();
  }
}

export function formatMessage(
  message: Pick<Message, 'timestamp' | 'author' | 'content' | 'attachments'>,
): string {
  const time = new Date(message.timestamp ?? 0).toISOString().slice(0, 16).replace('T', ' ');
  const lines = [`[${time} UTC] ${message.author.username}: ${message.content}`];
  for (const attachment of message.attachments) lines.push(`  Attachment: ${attachment.url}`);
  return lines.join('\n');
}

export async function sendTranscript(
  client: UsingClient,
  ticket: Ticket,
  channelId: string,
  transcriptChannelId: string,
  closedBy: User,
) {
  const history = await fetchHistory(client, channelId);
  const text = history.map(formatMessage).join('\n');
  await client.messages.write(transcriptChannelId, {
    content: `Ticket ${ticket.id}, opened by <@${ticket.openerId}> and closed by <@${closedBy.id}>.`,
    files: [
      new AttachmentBuilder()
        .setName(`ticket-${ticket.id}.txt`)
        .setFile('buffer', Buffer.from(text)),
    ],
  });
}
