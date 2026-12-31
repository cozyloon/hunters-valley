// What browsers keep from an earlier visit must not outlive the code that made it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
import { MADE } from '../js/made.js';
const FILES = ['jobs', 'paint', 'bodies', 'people', 'sdf', 'brutebody', 'riribody', 'houndbody', 'voices', 'math'], WAS = [3, '60117c344f537534'];
test('the kept shapes and sounds are thrown away when their making changes', () => {
  const h = createHash('sha256'); for (const f of FILES) h.update(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8').replace(/\r/g, '')); const now = h.digest('hex').slice(0, 16);
  assert.deepEqual([MADE, now], WAS, `raise MADE in js/made.js, then write [${MADE + 1}, '${now}'] here`);
});
