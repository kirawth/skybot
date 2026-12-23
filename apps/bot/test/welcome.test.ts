import { expect, test } from 'vitest';
import { renderWelcome } from '../src/services/welcome.js';

const values = { user: '<@1>', username: 'sky', server: 'Cloud', count: '42' };

test('fills in every placeholder, as often as it appears', () => {
  expect(renderWelcome('{user} {username} {server} {count} {user}', values)).toBe(
    '<@1> sky Cloud 42 <@1>',
  );
});

test('leaves unknown placeholders alone', () => {
  expect(renderWelcome('{guild} {USER}', values)).toBe('{guild} {USER}');
});

test('does not expand placeholders inside a name', () => {
  expect(renderWelcome('{username}', { ...values, username: '{count}$&' })).toBe('{count}$&');
});

test('fits in one Discord message', () => {
  const text = renderWelcome('{server}'.repeat(187), { ...values, server: 'x'.repeat(100) });
  expect(text).toHaveLength(2000);
});
