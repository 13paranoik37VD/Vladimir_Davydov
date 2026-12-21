const assert = require('node:assert/strict');
const { toggleIds, protectedObjectChanged } = require('../updates/alpha/object_selection.js');
const original = ['a', 'b'];
assert.deepEqual(toggleIds(original, 'c'), ['a', 'b', 'c']);
assert.deepEqual(toggleIds(original, 'b'), ['a']);
assert.deepEqual(toggleIds(['a'], 'a'), []);
assert.deepEqual(original, ['a', 'b']);
console.log('Alpha object selection: stable additive toggles without mutating input OK');

const protectedPJ = { id: 'pj', alphaLocked: true, visible: true, pos: [1, 2, 3], roll: 0 };
assert.equal(protectedObjectChanged(protectedPJ, { ...protectedPJ, visible: false }), false);
assert.equal(protectedObjectChanged(protectedPJ, { ...protectedPJ, pos: [2, 2, 3] }), true);
assert.equal(protectedObjectChanged(protectedPJ, { ...protectedPJ, roll: 90 }), true);
assert.equal(protectedObjectChanged(protectedPJ, null), true);
assert.equal(protectedObjectChanged(protectedPJ, { ...protectedPJ, alphaLocked: undefined }), true);
assert.equal(protectedObjectChanged(protectedPJ, { ...protectedPJ, alphaLocked: undefined }, true), false);
assert.equal(protectedObjectChanged(protectedPJ, { ...protectedPJ, alphaLocked: undefined, roll: 90 }, true), true);
console.log('Alpha object locks: protected geometry, deletion and explicit unlock OK');
