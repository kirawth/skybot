import { and, eq } from 'drizzle-orm';
import type { Db } from '../client.js';
import { autoroles, pendingMembers } from '../schema.js';

export function listAutoroles(db: Db, guildId: string): string[] {
  return db
    .select()
    .from(autoroles)
    .where(eq(autoroles.guildId, guildId))
    .all()
    .map((row) => row.roleId);
}

export function addAutorole(db: Db, guildId: string, roleId: string) {
  db.insert(autoroles).values({ guildId, roleId }).run();
}

/** Returns whether the role was an autorole. */
export function removeAutorole(db: Db, guildId: string, roleId: string): boolean {
  const { changes } = db
    .delete(autoroles)
    .where(and(eq(autoroles.guildId, guildId), eq(autoroles.roleId, roleId)))
    .run();
  return changes > 0;
}

/** Remembers a member who still has to pass membership screening. */
export function addPendingMember(db: Db, guildId: string, userId: string) {
  db.insert(pendingMembers).values({ guildId, userId }).onConflictDoNothing().run();
}

/** Returns whether the member was waiting for membership screening. */
export function removePendingMember(db: Db, guildId: string, userId: string): boolean {
  const { changes } = db
    .delete(pendingMembers)
    .where(and(eq(pendingMembers.guildId, guildId), eq(pendingMembers.userId, userId)))
    .run();
  return changes > 0;
}
