import { and, count, eq, lte } from 'drizzle-orm';
import type { Db } from '../client.js';
import { reminders } from '../schema.js';

export type Reminder = typeof reminders.$inferSelect;

export function createReminder(
  db: Db,
  reminder: Pick<Reminder, 'userId' | 'channelId' | 'text' | 'dueAt'>,
): Reminder {
  return db
    .insert(reminders)
    .values({ ...reminder, createdAt: new Date() })
    .returning()
    .get();
}

export function countReminders(db: Db, userId: string): number {
  const row = db
    .select({ total: count() })
    .from(reminders)
    .where(eq(reminders.userId, userId))
    .get();
  return row?.total ?? 0;
}

export function listReminders(db: Db, userId: string): Reminder[] {
  return db
    .select()
    .from(reminders)
    .where(eq(reminders.userId, userId))
    .orderBy(reminders.dueAt)
    .all();
}

export function listDueReminders(db: Db): Reminder[] {
  return db.select().from(reminders).where(lte(reminders.dueAt, new Date())).all();
}

/** Returns whether the member had a reminder with this ID. */
export function deleteReminder(db: Db, id: number, userId: string): boolean {
  const { changes } = db
    .delete(reminders)
    .where(and(eq(reminders.id, id), eq(reminders.userId, userId)))
    .run();
  return changes > 0;
}
