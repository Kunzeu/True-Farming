/** ponytail: smoke — tier progress, repeatable caps, and missing definitions */
import assert from 'node:assert/strict';
import { calculateAchievementPoints } from '../src/lib/gw2-achievement-points.ts';

const progress = [
  { id: 1, current: 4, done: false },
  { id: 2, done: true, repeated: 2 },
  { id: 3, done: true, unlocked: false },
];
const definitions = [
  { id: 1, flags: [], tiers: [{ count: 3, points: 2 }, { count: 5, points: 3 }] },
  { id: 2, flags: ['Repeatable'], point_cap: 25, tiers: [{ count: 1, points: 10 }] },
];

assert.deepEqual(calculateAchievementPoints(progress, definitions, 100, 50), { points: 177, complete: true });
assert.deepEqual(
  calculateAchievementPoints([...progress, { id: 4, done: true }], definitions, 100, 50),
  { points: 177, complete: false },
);
assert.deepEqual(calculateAchievementPoints([{ id: 4, done: false }], definitions), { points: 0, complete: true });
assert.deepEqual(
  calculateAchievementPoints(
    [{ id: 6, done: true }],
    [{ id: 6, flags: ['Daily'], tiers: [{ count: 1, points: 10 }] }],
    100,
    50,
  ),
  { points: 150, complete: true },
);
assert.deepEqual(
  calculateAchievementPoints([{ id: 5, done: true, repeated: 1 }], [
    { id: 5, flags: ['Repeatable'], tiers: [{ count: 1, points: 2 }] },
  ]),
  { points: 2, complete: false },
);

console.log('ok');
