import { beforeEach, expect, test } from 'vitest';
import {
  createCase,
  type Db,
  findWarning,
  listWarnings,
  openDatabase,
  removeWarning,
} from '../src/index.js';

let db: Db;
beforeEach(() => {
  db = openDatabase(':memory:');
});

const warn = (guildId: string) =>
  createCase(db, { guildId, type: 'warn', targetId: 'target', moderatorId: 'mod' });

test('numbers cases separately for each server', () => {
  expect([warn('a'), warn('a'), warn('b'), warn('a')].map((entry) => entry.number)).toEqual([
    1, 2, 1, 3,
  ]);
});

test('never reuses the number of a removed warning', () => {
  warn('a');
  const latest = warn('a');
  removeWarning(db, latest.id);

  expect(findWarning(db, 'a', latest.number)).toBeUndefined();
  expect(listWarnings(db, 'a', 'target')).toHaveLength(1);
  expect(warn('a').number).toBe(3);
});

test('does not find a warning from another server', () => {
  warn('a');
  expect(findWarning(db, 'b', 1)).toBeUndefined();
});
