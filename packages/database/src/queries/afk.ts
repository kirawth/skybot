import { and, eq } from 'drizzle-orm';
import type { Db } from '../client.js';
import { afk } from '../schema.js';

const isMember = (guildId: string, userId: string) =>
  and(eq(afk.guildId, guildId), eq(afk.userId, userId));

export function setAfk(db: Db, guildId: string, userId: string, status: string) {
  const values = { status, since: new Date() };
  db.insert(afk)
    .values({ guildId, userId, ...values })
    .onConflictDoUpdate({ target: [afk.guildId, afk.userId], set: values })
    .run();
}

export function getAfk(db: Db, guildId: string, userId: string) {
  return db.select().from(afk).where(isMember(guildId, userId)).get();
}

/** Returns whether the member was AFK. */
export function clearAfk(db: Db, guildId: string, userId: string): boolean {
  return db.delete(afk).where(isMember(guildId, userId)).run().changes > 0;
}
