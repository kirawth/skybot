import { clearAfk, getAfk } from '@skybot/database';
import { timestamp } from '@skybot/ui';
import { GuildMember, type Message } from 'seyfert';

const MAX_ANNOUNCED = 5;

export async function handleAfk(message: Message) {
  const { guildId, author, client } = message;
  if (!guildId || author.bot) return;

  const lines: string[] = [];
  if (clearAfk(client.db, guildId, author.id))
    lines.push('Welcome back. Your AFK status is cleared.');

  for (const user of message.mentions.users) {
    const status = user.id === author.id ? undefined : getAfk(client.db, guildId, user.id);
    if (!status) continue;
    const name = user instanceof GuildMember ? user.displayName : user.name;
    lines.push(`${name} is AFK since ${timestamp(status.since)}: ${status.status}`);
  }
  if (lines.length > 0)
    await message.reply({ content: lines.slice(0, MAX_ANNOUNCED).join('\n') }, false);
}
