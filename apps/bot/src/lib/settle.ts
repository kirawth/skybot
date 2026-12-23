import type { UsingClient } from 'seyfert';

/** Runs independent handlers for one event, so a failure in one feature doesn't stop the others. */
export async function settle(client: UsingClient, ...handlers: Promise<unknown>[]) {
  for (const result of await Promise.allSettled(handlers))
    if (result.status === 'rejected') client.logger.error(result.reason);
}
