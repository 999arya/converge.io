import test from 'node:test';
import assert from 'node:assert/strict';
import { getWelcomeMessage, getWelcomeName } from './welcome.ts';

test('getWelcomeName uses the Reddit username without the u/ prefix', () => {
  assert.equal(getWelcomeName('Warm-Restaurant5772'), 'Warm-Restaurant5772');
  assert.equal(getWelcomeName('u/Warm-Restaurant5772'), 'Warm-Restaurant5772');
  assert.equal(getWelcomeName('  Warm-Restaurant5772  '), 'Warm-Restaurant5772');
});

test('getWelcomeName falls back for missing usernames', () => {
  assert.equal(getWelcomeName(null), 'there');
  assert.equal(getWelcomeName(undefined), 'there');
  assert.equal(getWelcomeName('   '), 'there');
});

test('getWelcomeMessage personalizes the greeting', () => {
  assert.equal(
    getWelcomeMessage('Warm-Restaurant5772'),
    'Hey Warm-Restaurant5772 — ready to make it spotless?'
  );
  assert.equal(getWelcomeMessage(null), 'Hey there — ready to make it spotless?');
});
