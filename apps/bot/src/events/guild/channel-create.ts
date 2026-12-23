import { createEvent } from 'seyfert';
import { sendLog } from '../../services/logging.js';

export default createEvent({
  data: { name: 'channelCreate' },
  async run(channel, client) {
    if (!channel.isGuild() || !channel.guildId) return;
    await sendLog(client, channel.guildId, 'Channel created', `<#${channel.id}> (${channel.name})`);
  },
});
