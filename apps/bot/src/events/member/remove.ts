import { setTimeout as delay } from 'node:timers/promises';
import { removePendingMember } from '@skybot/database';
import { createEvent } from 'seyfert';
import { sendLog } from '../../services/logging.js';
import { wasExpected } from '../../services/removals.js';

// Discord sends the ban and the leave in no fixed order, so give the ban a moment to arrive.
const BAN_GRACE = 1_500;

export default createEvent({
  data: { name: 'guildMemberRemove' },
  async run({ guildId, user }, client) {
    removePendingMember(client.db, guildId, user.id);
    await delay(BAN_GRACE);
    if (wasExpected(guildId, user.id, 'leave')) return;
    await sendLog(client, guildId, 'Member left', `<@${user.id}> (${user.username})`);
  },
});
