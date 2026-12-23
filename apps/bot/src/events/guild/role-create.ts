import { createEvent } from 'seyfert';
import { sendLog } from '../../services/logging.js';

export default createEvent({
  data: { name: 'guildRoleCreate' },
  run: (role, client) =>
    sendLog(client, role.guildId, 'Role created', `<@&${role.id}> (${role.name})`),
});
