import { getLogChannel } from '@skybot/database';
import { createEvent } from 'seyfert';
import { sendLog } from '../../services/logging.js';

export default createEvent({
  data: { name: 'messageDeleteBulk' },
  async run({ guild_id: guildId, channel_id: channelId, ids }, client) {
    if (!guildId || channelId === getLogChannel(client.db, guildId)) return;
    await sendLog(
      client,
      guildId,
      'Messages deleted in bulk',
      `Channel: <#${channelId}>\nMessages: ${ids.length}`,
    );
  },
});
