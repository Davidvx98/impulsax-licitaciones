import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { toInlineJson } from '../../src/lib/records.ts';

describe('records · toInlineJson', () => {
  it('escapa <, U+2028 y U+2029 y conserva el valor (ida y vuelta con JSON.parse)', () => {
    const value = { a: '</script><b>', b: `x${String.fromCharCode(0x2028)}y${String.fromCharCode(0x2029)}z`, n: 1 };
    const out = toInlineJson(value);
    assert.equal(out.includes('<'), false);
    assert.equal(out.includes(String.fromCharCode(0x2028)), false);
    assert.equal(out.includes(String.fromCharCode(0x2029)), false);
    assert.ok(out.includes('\\u003c/script>'));
    assert.ok(out.includes('\\u2028') && out.includes('\\u2029'));
    assert.deepEqual(JSON.parse(out), value);
  });
});
