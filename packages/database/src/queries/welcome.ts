import { eq } from 'drizzle-orm';
import type { Db } from '../client.js';
import { welcomeSettings } from '../schema.js';

type WelcomeSettings = typeof welcomeSettings.$inferSelect;

export function getWelcomeSettings(db: Db, guildId: string): WelcomeSettings | undefined {
  return db.select().from(welcomeSettings).where(eq(welcomeSettings.guildId, guildId)).get();
}

export function saveWelcomeSettings(db: Db, { guildId, ...settings }: WelcomeSettings) {
  db.insert(welcomeSettings)
    .values({ guildId, ...settings })
    .onConflictDoUpdate({ target: welcomeSettings.guildId, set: settings })
    .run();
}

/** Returns whether welcome messages were on. */
export function clearWelcomeSettings(db: Db, guildId: string): boolean {
  return db.delete(welcomeSettings).where(eq(welcomeSettings.guildId, guildId)).run().changes > 0;
}
