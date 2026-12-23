import { beforeEach, expect, test } from 'vitest';
import {
  closeTicketByChannel,
  type Db,
  openDatabase,
  releaseUnfinishedTickets,
  reserveTicket,
  setTicketChannel,
} from '../src/index.js';

let db: Db;
beforeEach(() => {
  db = openDatabase(':memory:');
});

test('allows one open ticket per member per server', () => {
  expect(reserveTicket(db, 'guild', 'member')).toBeDefined();
  expect(reserveTicket(db, 'guild', 'member')).toBeUndefined();
  expect(reserveTicket(db, 'guild', 'other')).toBeDefined();
  expect(reserveTicket(db, 'elsewhere', 'member')).toBeDefined();
});

test('lets a member open another ticket once the first is closed', () => {
  const ticket = reserveTicket(db, 'guild', 'member');
  setTicketChannel(db, ticket?.id ?? 0, 'channel');
  closeTicketByChannel(db, 'channel');
  expect(reserveTicket(db, 'guild', 'member')).toBeDefined();
});

test('releases only tickets that never got a channel', () => {
  const finished = reserveTicket(db, 'guild', 'finished');
  setTicketChannel(db, finished?.id ?? 0, 'channel');
  reserveTicket(db, 'guild', 'interrupted');

  releaseUnfinishedTickets(db);

  expect(reserveTicket(db, 'guild', 'finished')).toBeUndefined();
  expect(reserveTicket(db, 'guild', 'interrupted')).toBeDefined();
});
