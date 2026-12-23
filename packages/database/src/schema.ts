import { isNull } from 'drizzle-orm';
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export const cases = sqliteTable(
  'cases',
  {
    id: integer().primaryKey(),
    guildId: text().notNull(),
    number: integer().notNull(),
    type: text({
      enum: ['ban', 'unban', 'kick', 'timeout', 'untimeout', 'warn'],
    }).notNull(),
    targetId: text().notNull(),
    moderatorId: text().notNull(),
    reason: text(),
    createdAt: integer({ mode: 'timestamp_ms' }).notNull(),
    expiresAt: integer({ mode: 'timestamp_ms' }),
    // Removed warnings keep their row so their case number is never reused.
    removedAt: integer({ mode: 'timestamp_ms' }),
  },
  (table) => [
    uniqueIndex('cases_guild_number').on(table.guildId, table.number),
    index('cases_guild_target').on(table.guildId, table.targetId),
  ],
);

export const logSettings = sqliteTable('log_settings', {
  guildId: text().primaryKey(),
  channelId: text().notNull(),
});

export const ticketSettings = sqliteTable('ticket_settings', {
  guildId: text().primaryKey(),
  categoryId: text().notNull(),
  staffRoleId: text().notNull(),
  transcriptChannelId: text(),
});

export const tickets = sqliteTable(
  'tickets',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    guildId: text().notNull(),
    openerId: text().notNull(),
    // Null while the channel is being created.
    channelId: text().unique(),
    openedAt: integer({ mode: 'timestamp_ms' }).notNull(),
    closedAt: integer({ mode: 'timestamp_ms' }),
  },
  (table) => [
    uniqueIndex('tickets_one_open_per_member')
      .on(table.guildId, table.openerId)
      .where(isNull(table.closedAt)),
  ],
);

export const welcomeSettings = sqliteTable('welcome_settings', {
  guildId: text().primaryKey(),
  channelId: text().notNull(),
  message: text().notNull(),
});

export const autoroles = sqliteTable(
  'autoroles',
  {
    guildId: text().notNull(),
    roleId: text().notNull(),
  },
  (table) => [primaryKey({ columns: [table.guildId, table.roleId] })],
);

// Members who still have to pass membership screening before they get the autoroles.
export const pendingMembers = sqliteTable(
  'pending_members',
  {
    guildId: text().notNull(),
    userId: text().notNull(),
  },
  (table) => [primaryKey({ columns: [table.guildId, table.userId] })],
);

export const afk = sqliteTable(
  'afk',
  {
    guildId: text().notNull(),
    userId: text().notNull(),
    status: text().notNull(),
    since: integer({ mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.guildId, table.userId] })],
);

export const reminders = sqliteTable(
  'reminders',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    userId: text().notNull(),
    channelId: text().notNull(),
    text: text().notNull(),
    createdAt: integer({ mode: 'timestamp_ms' }).notNull(),
    dueAt: integer({ mode: 'timestamp_ms' }).notNull(),
  },
  (table) => [index('reminders_due').on(table.dueAt), index('reminders_user').on(table.userId)],
);
