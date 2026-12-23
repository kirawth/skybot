import { createEvent, GatewayCloseCodes } from 'seyfert';

export default createEvent({
  data: { name: 'shardDisconnect' },
  run({ code }) {
    if (code !== GatewayCloseCodes.DisallowedIntents) return;
    console.error(
      'Discord refused the connection. Turn on the Server Members and Message Content intents on the Bot page of the developer portal, then start SkyBot again.',
    );
    process.exit(1);
  },
});
