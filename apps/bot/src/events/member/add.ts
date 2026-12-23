import { timestamp } from '@skybot/ui';
import { createEvent } from 'seyfert';
import { settle } from '../../lib/settle.js';
import { handleJoin } from '../../services/autorole.js';
import { sendLog } from '../../services/logging.js';
import { sendWelcome } from '../../services/welcome.js';

export default createEvent({
  data: { name: 'guildMemberAdd' },
  run: (member, client) =>
    settle(
      client,
      sendLog(
        client,
        member.guildId,
        'Member joined',
        `<@${member.id}> (${member.username})\nAccount created: ${timestamp(member.createdAt)}`,
      ),
      sendWelcome(client, member),
      handleJoin(client, member),
    ),
});
