const assert = require('node:assert/strict');
const fs = require('node:fs');
const { numericResult, adjustment, constraints } = require('../updates/alpha/numeric.js');
const html = fs.readFileSync('D3_Project_Builder.html', 'utf8');
const start = html.indexOf('function calcExpression0218(raw)');
const end = html.indexOf('(function calculator0218()', start);
assert(start > 0 && end > start);
const parse = new Function(html.slice(start, end) + ';return calcExpression0218')();
const unrestricted = { min: -Infinity, max: Infinity, step: null, base: 0, integer: false };
for (const [expression, expected] of [
  ['100+100', 200], ['1920*4', 7680], ['3840/2', 1920], ['12,5-0.8', 11.7],
  ['(1920*3)-200', 5560], ['360/12', 30], ['1920*0.1', 192], ['-3*(2+5)', -21],
  ['2+3*4', 14], ['0.1+0.2', 0.3], ['1e-3*2', 0.002],
]) assert.equal(numericResult(expression, unrestricted, parse), expected);
for (const expression of ['1/0', '1++foo', '1;alert(1)', 'Math.pow(2,2)', '(', '', '1e1000']) {
  assert.throws(() => numericResult(expression, unrestricted, parse));
}
const pixels = { min: 1, max: 8192, step: 1, base: 1, integer: true };
assert.equal(numericResult('1920*2', pixels, parse), 3840);
assert.throws(() => numericResult('0', pixels, parse));
assert.throws(() => numericResult('8193', pixels, parse));
assert.throws(() => numericResult('5/2', pixels, parse));
assert.equal(adjustment(8190, 10, pixels), 8192);
assert.equal(adjustment(100, 1, pixels, 10), 110);
assert.equal(adjustment(1, -3, pixels), 1);
assert.equal(adjustment(12, 1, unrestricted, 0.1), 12.1);
const decimals = { min: -10, max: 10, step: .1, base: -10, integer: false };
assert.equal(numericResult('3/10', decimals, parse), .3);
assert.throws(() => numericResult('1/3', decimals, parse));
assert.equal(adjustment(0.1, 2, decimals), .3);
assert.equal(adjustment(1, 1, { ...decimals, min: -100000, max: 100000, base: -100000 }), 1.1);
assert.equal(adjustment(.9, 1, { ...decimals, min: 0, max: .95, base: 0 }), .9);
const mockField = {
  type: 'number', inputMode: '', dataset: { int: '1' },
  getAttribute: name => ({ min: '1', max: '8192', step: '1', value: '1920' })[name] ?? null,
};
assert.deepEqual(constraints(mockField), pixels);
console.log('Alpha inline numeric: arithmetic, invalid expressions, bounds, step, integer and adjustment checks OK');
