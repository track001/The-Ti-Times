import assert from 'node:assert/strict';
import {displayTitle,displayProse} from '../src/editorialTypography.js';
const original='A\u2014B';
assert.equal(displayTitle(original),'A · B');
assert.equal(displayProse(original),'A, B');
assert.equal(displayTitle('A – B'),'A – B');
assert.equal(displayProse(null),null);
assert.equal(original,'A\u2014B');
console.log('Editorial punctuation checks passed');
