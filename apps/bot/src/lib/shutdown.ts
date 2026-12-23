import type { UsingClient } from 'seyfert';

export async function shutdown(client: UsingClient) {
  client.logger.info('Shutting down');
  // Unset when a signal arrives before the gateway has connected.
  client.gateway?.disconnectAll();
  await client.close();
  client.db.$client.close();
  process.exit(0);
}
