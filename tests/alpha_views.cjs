const assert = require('node:assert/strict');
const { layoutIndices, oppositeBasis } = require('../updates/alpha/views.js');
assert.deepEqual(layoutIndices(1),[0]);
assert.deepEqual(layoutIndices(2),[0,1]);
assert.deepEqual(layoutIndices(4),[0,1,2,3]);
assert.deepEqual(layoutIndices(4,2),[2]);
assert.deepEqual(layoutIndices(2,3),[0,1]);
assert.throws(()=>layoutIndices(3));
for(const mode of ['bottom','back','left']) {
 const b=oppositeBasis(mode),dot=(a,c)=>a.reduce((s,n,i)=>s+n*c[i],0);
 assert.equal(dot(b.right,b.up),0);assert.equal(dot(b.right,b.depth),0);assert.equal(dot(b.up,b.depth),0);
 for(const a of Object.values(b))assert.equal(dot(a,a),1);
}
assert.equal(oppositeBasis('orbit'),null);
console.log('Alpha views: layout counts, independent expansion and orthogonal reverse views OK');
