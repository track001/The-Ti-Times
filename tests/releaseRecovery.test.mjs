import assert from 'node:assert/strict';
import {isReleaseAssetError,freshEditionUrl} from '../src/releaseRecovery.js';
assert.equal(isReleaseAssetError(new TypeError('Failed to fetch dynamically imported module: https://example.test/assets/FlightTracker.js')),true);
assert.equal(isReleaseAssetError(new Error('Importing a module script failed')),true);
assert.equal(isReleaseAssetError(new Error('Cannot read properties of undefined')),false);
assert.equal(freshEditionUrl({href:'https://example.test/The-Ti-Times/?code=old#access_token=old'},123),'/The-Ti-Times/?editionRefresh=123');
console.log('Release recovery checks passed');
