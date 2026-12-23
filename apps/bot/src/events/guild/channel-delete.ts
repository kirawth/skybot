import { closeTicketByChannel } from '@skybot/database';
import { createEvent } from 'seyfert';
import { sendLog } from '../../services/logging.js';

export default createEvent({
  data: { name: 'channelDelete' },
  async run(channel, client) {
    closeTicketByChannel(client.db, channel.id);
    if (!channel.isGuild() || !channel.guildId) return;
    await sendLog(client, channel.guildId, 'Channel deleted', `${channel.name} (${channel.id})`);
  },
});
