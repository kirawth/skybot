type Removal = 'ban' | 'unban' | 'leave';

const EXPIRY = 30_000;
const expected = new Set<string>();

const keyOf = (guildId: string, userId: string, kind: Removal) => `${guildId}:${userId}:${kind}`;

/**
 * Marks gateway events that another log entry already covers, such as the leave that follows a ban.
 * Call the returned function if the action failed and the events will never come.
 */
export function expectRemoval(guildId: string, userId: string, ...kinds: Removal[]): () => void {
  const keys = kinds.map((kind) => keyOf(guildId, userId, kind));
  const forget = () => {
    for (const key of keys) expected.delete(key);
  };
  for (const key of keys) expected.add(key);
  setTimeout(forget, EXPIRY).unref();
  return forget;
}

/** Whether the event was expected. Each mark counts once. */
export function wasExpected(guildId: string, userId: string, kind: Removal): boolean {
  return expected.delete(keyOf(guildId, userId, kind));
}
