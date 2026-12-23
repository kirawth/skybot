import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import type { Db } from '../client.js';
import { cases } from '../schema.js';

export type Case = typeof cases.$inferSelect;
export type NewCase = Pick<Case, 'guildId' | 'type' | 'targetId' | 'moderatorId'> &
  Partial<Pick<Case, 'reason' | 'expiresAt'>>;

/** Saves a case under the next free number of its server. */
export function createCase(db: Db, entry: NewCase): Case {
  return db
    .insert(cases)
    .values({
      ...entry,
      number: sql`(select coalesce(max(number), 0) + 1 from cases where guild_id = ${entry.guildId})`,
      createdAt: new Date(),
    })
    .returning()
    .get();
}

const isActiveWarning = (guildId: string) =>
  and(eq(cases.guildId, guildId), eq(cases.type, 'warn'), isNull(cases.removedAt));

export function listWarnings(db: Db, guildId: string, targetId: string): Case[] {
  return db
    .select()
    .from(cases)
    .where(and(isActiveWarning(guildId), eq(cases.targetId, targetId)))
    .orderBy(desc(cases.number))
    .all();
}

export function findWarning(db: Db, guildId: string, number: number): Case | undefined {
  return db
    .select()
    .from(cases)
    .where(and(isActiveWarning(guildId), eq(cases.number, number)))
    .get();
}

export function removeWarning(db: Db, id: number) {
  db.update(cases).set({ removedAt: new Date() }).where(eq(cases.id, id)).run();
}
