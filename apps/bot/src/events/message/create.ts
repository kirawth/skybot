import { createEvent } from 'seyfert';
import { handleAfk } from '../../services/afk.js';

export default createEvent({
  data: { name: 'messageCreate' },
  run: (message) => handleAfk(message),
});
