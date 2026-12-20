const assert = require('node:assert/strict');
const { toggleIds } = require('../updates/alpha/object_selection.js');
const original = ['a', 'b'];
assert.deepEqual(toggleIds(original, 'c'), ['a', 'b', 'c']);
assert.deepEqual(toggleIds(original, 'b'), ['a']);
assert.deepEqual(toggleIds(['a'], 'a'), []);
assert.deepEqual(original, ['a', 'b']);
console.log('Alpha object selection: stable additive toggles without mutating input OK');
