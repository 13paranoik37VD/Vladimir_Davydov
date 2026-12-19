const assert = require('node:assert/strict');
const {dockHeight}=require('../updates/alpha/timeline.js');
assert.equal(dockHeight(260,800),260);
assert.equal(dockHeight(700,800),630);
assert.equal(dockHeight(20,800),130);
assert.equal(dockHeight(300,220),100);
console.log('Alpha Timeline dock: height and viewport constraints OK');
