import { eq } from 'drizzle-orm';
import type { Db } from '../client.js';
import { logSettings } from '../schema.js';

export function getLogChannel(db: Db, guildId: string): string | undefined {
  return db.select().from(logSettings).where(eq(logSettings.guildId, guildId)).get()?.channelId;
}

export function setLogChannel(db: Db, guildId: string, channelId: string) {
  db.insert(logSettings)
    .values({ guildId, channelId })
    .onConflictDoUpdate({ target: logSettings.guildId, set: { channelId } })
    .run();
}

/** Returns whether logging was on. */
export function clearLogChannel(db: Db, guildId: string): boolean {
  return db.delete(logSettings).where(eq(logSettings.guildId, guildId)).run().changes > 0;
}
