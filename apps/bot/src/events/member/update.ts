import { createEvent } from 'seyfert';
import { handleScreening } from '../../services/autorole.js';

export default createEvent({
  data: { name: 'guildMemberUpdate' },
  run: ([member], client) => handleScreening(client, member),
});
