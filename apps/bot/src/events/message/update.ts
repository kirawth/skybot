import { getLogChannel } from '@skybot/database';
import { createEvent } from 'seyfert';
import { describeAuthor, quote, sendLog } from '../../services/logging.js';

const RECENT = 60_000;

export default createEvent({
  data: { name: 'messageUpdate' },
  async run([message, old], client) {
    const { guildId, channelId } = message;
    if (!guildId || message.author.bot || channelId === getLogChannel(client.db, guildId)) return;
    // Discord also sends updates for link previews and pins, where the text stays the same. Without
    // a cached copy to compare, only a recent edit time shows that the text really changed.
    const editedAt = Date.parse(message.editedTimestamp ?? '');
    if (old ? old.content === message.content : !(Date.now() - editedAt < RECENT)) return;

    await sendLog(
      client,
      guildId,
      'Message edited',
      `${describeAuthor(message)}\nChannel: <#${channelId}>\n[Go to message](${message.url})`,
      quote('Before', old?.content),
      quote('After', message.content),
    );
  },
});
