import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDuration,
  formatSubreddit,
  getDailyPuzzleIndex,
  getFlairTier,
  getStarsForElapsedMs,
  getTodayPuzzleId,
  shuffleWithSeed,
} from './gameTypes.ts';

test('formatSubreddit adds r/ prefix if missing', () => {
  assert.equal(formatSubreddit('Breadit'), 'r/Breadit');
  assert.equal(formatSubreddit('r/Breadit'), 'r/Breadit');
  assert.equal(formatSubreddit('woodworking'), 'r/woodworking');
});

test('getFlairTier calculates proper RPG tier thresholds', () => {
  assert.equal(getFlairTier(0), 'Novice');
  assert.equal(getFlairTier(4), 'Novice');
  assert.equal(getFlairTier(5), 'Connector');
  assert.equal(getFlairTier(14), 'Connector');
  assert.equal(getFlairTier(15), 'Pattern Seeker');
  assert.equal(getFlairTier(29), 'Pattern Seeker');
  assert.equal(getFlairTier(30), 'Community Explorer');
  assert.equal(getFlairTier(59), 'Community Explorer');
  assert.equal(getFlairTier(60), 'Converger');
  assert.equal(getFlairTier(150), 'Converger');
});

test('getTodayPuzzleId returns valid YYYY-MM-DD date string', () => {
  const todayId = getTodayPuzzleId();
  assert.match(todayId, /^\d{4}-\d{2}-\d{2}$/);
});

test('getDailyPuzzleIndex produces deterministic bounded index', () => {
  const index1 = getDailyPuzzleIndex('2026-11-29', 7);
  const index2 = getDailyPuzzleIndex('2026-11-29', 7);
  assert.equal(index1, index2);
  assert.ok(index1 >= 0 && index1 < 7);

  const futureIndex = getDailyPuzzleIndex('2027-04-15', 7);
  assert.ok(futureIndex >= 0 && futureIndex < 7);
});

test('getDailyPuzzleIndex handles edge bank sizes', () => {
  assert.equal(getDailyPuzzleIndex('2026-11-29', 0), 0);
  assert.equal(getDailyPuzzleIndex('2026-11-29', 1), 0);
});

test('shuffleWithSeed is deterministic and preserves all items', () => {
  const items = ['p1', 'p2', 'p3', 'p4', 'p5'];
  const first = shuffleWithSeed(items, '2026-12-01');
  const second = shuffleWithSeed(items, '2026-12-01');

  assert.deepEqual(first, second);
  assert.deepEqual([...first].sort(), [...items].sort());
});

test('getStarsForElapsedMs uses the 90s and 180s scoring bands', () => {
  assert.equal(getStarsForElapsedMs(0), 3);
  assert.equal(getStarsForElapsedMs(89_999), 3);
  assert.equal(getStarsForElapsedMs(90_000), 2);
  assert.equal(getStarsForElapsedMs(180_000), 2);
  assert.equal(getStarsForElapsedMs(180_001), 1);
});

test('formatDuration renders whole seconds as minutes and seconds', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(89_000), '1:29');
  assert.equal(formatDuration(90_000), '1:30');
  assert.equal(formatDuration(185_000), '3:05');
});
