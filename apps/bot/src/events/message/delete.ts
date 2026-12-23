import { getLogChannel } from '@skybot/database';
import { createEvent } from 'seyfert';
import { describeAuthor, quote, sendLog } from '../../services/logging.js';

export default createEvent({
  data: { name: 'messageDelete' },
  async run(message, client) {
    const { guildId, channelId } = message;
    if (!guildId || channelId === getLogChannel(client.db, guildId)) return;

    const cached = 'author' in message ? message : undefined;
    if (cached?.author.bot) return;
    const lines = [`Channel: <#${channelId}>`];
    if (cached) lines.unshift(describeAuthor(cached));
    await sendLog(
      client,
      guildId,
      'Message deleted',
      lines.join('\n'),
      quote('Content', cached?.content),
    );
  },
});
