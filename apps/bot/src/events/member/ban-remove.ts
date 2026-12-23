import { createEvent } from 'seyfert';
import { sendLog } from '../../services/logging.js';
import { wasExpected } from '../../services/removals.js';

export default createEvent({
  data: { name: 'guildBanRemove' },
  async run({ guildId, user }, client) {
    if (wasExpected(guildId, user.id, 'unban')) return;
    await sendLog(client, guildId, 'Member unbanned', `<@${user.id}> (${user.username})`);
  },
});
