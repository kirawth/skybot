import { createEvent } from 'seyfert';
import { sendLog } from '../../services/logging.js';
import { expectRemoval, wasExpected } from '../../services/removals.js';

export default createEvent({
  data: { name: 'guildBanAdd' },
  async run({ guildId, user }, client) {
    if (wasExpected(guildId, user.id, 'ban')) return;
    expectRemoval(guildId, user.id, 'leave');
    await sendLog(client, guildId, 'Member banned', `<@${user.id}> (${user.username})`);
  },
});
