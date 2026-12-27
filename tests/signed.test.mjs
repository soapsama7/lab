import test from 'node:test'
import assert from 'node:assert/strict'
import {
  encode,
  decode,
  stages,
  offsetSteps,
} from '../src/experiments/signed/core.ts'
for (const w of [4, 8, 16, 32]) {
  test(w + ' 位编码、反向解读与演示', () => {
    const h = 2 ** (w - 1)
    assert.deepEqual(decode(h, w), [-0, 1 - h, -h, 0])
    assert.deepEqual(encode(-0, w), [h, 2 * h - 1, 0, h])
    assert.deepEqual(encode(-h, w), [null, null, h, 0])
    assert.throws(() => encode(h, w))
    assert.throws(() => encode(-h - 1, w))
    const values =
      w <= 16
        ? Array.from({ length: 2 * h }, (_, i) => i - h)
        : [-h, 1 - h, -123456789, -1, 0, 1, h - 1]
    for (const x of [...values, -0]) {
      const codes = encode(x, w)
      assert.equal(codes[2], x === 0 ? 0 : x < 0 ? 2 * h + x : x)
      assert.equal(codes[3], h + x)
      assert.equal((codes[2] ^ h) >>> 0, codes[3])
      assert.equal(offsetSteps(x, w).at(-1)[0], codes[3])
      codes.forEach((code, k) => {
        if (code !== null)
          assert.equal(decode(code, w)[k], k >= 2 && x === 0 ? 0 : x)
      })
      if (w <= 8 || x % 997 === 0 || w === 32)
        for (const quick of [true, false])
          assert.equal(stages(x, w, quick).at(-1)[0], codes[2])
    }
  })
}
test('负十二连续进位', () =>
  assert.deepEqual(
    stages(-12, 8, false)
      .slice(-4)
      .map((s) => s[0]),
    [243, 242, 240, 244],
  ))
