import { removeAutorole } from '@skybot/database';
import { createEvent, GuildRole } from 'seyfert';
import { sendLog } from '../../services/logging.js';

export default createEvent({
  data: { name: 'guildRoleDelete' },
  async run(role, client) {
    const [id, name] = role instanceof GuildRole ? [role.id, role.name] : [role.roleId, 'Unknown'];
    removeAutorole(client.db, role.guildId, id);
    await sendLog(client, role.guildId, 'Role deleted', `${name} (${id})`);
  },
});
