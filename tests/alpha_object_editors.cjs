const assert = require('node:assert/strict');
const { editorKey } = require('../updates/alpha/object_editors.js');
assert.notEqual(editorKey('one','same'),editorKey('two','same'));
assert.notEqual(editorKey('a:b','c'),editorKey('a','b:c'));
assert.equal(editorKey('p','LED 01'),'object:p:LED%2001');
console.log('Alpha object editors: isolated stable editor identity OK');
