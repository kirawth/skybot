import { and, eq, isNull } from 'drizzle-orm';
import type { Db } from '../client.js';
import { ticketSettings, tickets } from '../schema.js';

export type Ticket = typeof tickets.$inferSelect;
export type TicketSettings = typeof ticketSettings.$inferSelect;

export function getTicketSettings(db: Db, guildId: string): TicketSettings | undefined {
  return db.select().from(ticketSettings).where(eq(ticketSettings.guildId, guildId)).get();
}

export function saveTicketSettings(db: Db, { guildId, ...settings }: TicketSettings) {
  db.insert(ticketSettings)
    .values({ guildId, ...settings })
    .onConflictDoUpdate({ target: ticketSettings.guildId, set: settings })
    .run();
}

/** Returns undefined when the member already has an open ticket. The unique index decides. */
export function reserveTicket(db: Db, guildId: string, openerId: string): Ticket | undefined {
  return db
    .insert(tickets)
    .values({ guildId, openerId, openedAt: new Date() })
    .onConflictDoNothing()
    .returning()
    .get();
}

export function releaseTicket(db: Db, id: number) {
  db.delete(tickets).where(eq(tickets.id, id)).run();
}

/** Drops reservations left behind when the bot stopped while creating a ticket channel. */
export function releaseUnfinishedTickets(db: Db) {
  db.delete(tickets).where(isNull(tickets.channelId)).run();
}

export function setTicketChannel(db: Db, id: number, channelId: string) {
  db.update(tickets).set({ channelId }).where(eq(tickets.id, id)).run();
}

export function findOpenTicket(db: Db, guildId: string, openerId: string): Ticket | undefined {
  return db
    .select()
    .from(tickets)
    .where(
      and(eq(tickets.guildId, guildId), eq(tickets.openerId, openerId), isNull(tickets.closedAt)),
    )
    .get();
}

const isOpenIn = (channelId: string) =>
  and(eq(tickets.channelId, channelId), isNull(tickets.closedAt));

export function findTicketByChannel(db: Db, channelId: string): Ticket | undefined {
  return db.select().from(tickets).where(isOpenIn(channelId)).get();
}

export function closeTicketByChannel(db: Db, channelId: string) {
  db.update(tickets).set({ closedAt: new Date() }).where(isOpenIn(channelId)).run();
}
