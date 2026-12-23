import { expect, test } from 'vitest';
import { type HierarchyCheck, hierarchyProblem } from '../src/lib/hierarchy.js';

const role = (position: number, id = `${position}`) => ({ id, position });

const check = (overrides: Partial<HierarchyCheck>) =>
  hierarchyProblem({
    ownerId: 'owner',
    moderator: { id: 'moderator', topRole: role(5) },
    bot: { id: 'bot', topRole: role(8) },
    target: { id: 'target', topRole: role(1) },
    ...overrides,
  });

test('allows a target below both the moderator and the bot', () => {
  expect(check({})).toBeUndefined();
});

test.each([
  ['the moderator', 'moderator'],
  ['the bot', 'bot'],
  ['the server owner', 'owner'],
])('refuses to act on %s', (_, id) => {
  expect(check({ target: { id, topRole: role(1) } })).toBeDefined();
});

test.each([5, 6])('refuses a target at position %i when the moderator is at 5', (position) => {
  expect(check({ target: { id: 'target', topRole: role(position) } })).toMatch(/below yours/);
});

test('exempts the server owner from the moderator check but not from the bot check', () => {
  const owner = { id: 'owner', topRole: role(0) };
  expect(check({ moderator: owner })).toBeUndefined();
  expect(check({ moderator: owner, target: { id: 'target', topRole: role(8) } })).toMatch(/mine/);
});

test('breaks position ties by role age, as Discord does', () => {
  const target = { id: 'target', topRole: role(5, '20') };
  expect(check({ target, moderator: { id: 'moderator', topRole: role(5, '10') } })).toBeUndefined();
  expect(check({ target, moderator: { id: 'moderator', topRole: role(5, '30') } })).toBeDefined();
});

test('allows banning someone who is not in the server', () => {
  expect(check({ target: { id: 'target' } })).toBeUndefined();
});
