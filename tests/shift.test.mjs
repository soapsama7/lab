import test from 'node:test'
import assert from 'node:assert/strict'
import { shift, arithmetic } from '../src/experiments/shift/core.ts'
import { encode, decode } from '../src/experiments/signed/core.ts'
const bin = (v, w) => v.toString(2).padStart(w, '0')
for (const w of [4, 8, 16, 32]) {
  const h = 2 ** (w - 1)
  const all =
    w <= 8
      ? Array.from({ length: h * 2 }, (_, i) => i)
      : [
          0,
          1,
          2,
          3,
          h / 2 - 1,
          h / 2,
          h - 1,
          h,
          h + 1,
          h * 1.5,
          h * 2 - 13,
          h * 2 - 2,
          h * 2 - 1,
        ]
  test(w + ' 位算术移位与真值运算对照', () => {
    for (const word of all) {
      const bits = bin(word, w)
      arithmetic.forEach((kind, k) => {
        const x = decode(word, w)[k]
        const l = shift(bits, kind, 'left'),
          r = shift(bits, kind, 'right')
        assert.equal(l.overflow, x * 2 >= h || x * 2 < (k === 2 ? -h : 1 - h))
        if (!l.overflow)
          assert.equal(parseInt(l.result, 2), encode(x * 2, w)[k])
        assert.equal(r.inexact, x % 2 !== 0)
        assert.equal(
          parseInt(r.result, 2),
          encode(k === 2 ? Math.floor(x / 2) : Math.trunc(x / 2), w)[k],
        )
      })
    }
  })
  test(w + ' 位逻辑与循环移位，含 CF 往返', () => {
    for (const word of all) {
      const bits = bin(word, w)
      const l = shift(bits, 'logical', 'left'),
        r = shift(bits, 'logical', 'right')
      assert.equal(l.result, bin((word * 2) % (h * 2), w))
      assert.equal(r.result, bin(Math.floor(word / 2), w))
      assert.equal(l.overflow, word >= h)
      assert.equal(r.inexact, word % 2 === 1)
      for (const kind of ['rotate', 'carry'])
        for (const c of [0, 1]) {
          const a = shift(bits, kind, 'left', c)
          assert.equal(
            a.result,
            bin(
              ((word * 2) % (2 * h)) +
                (kind === 'carry' ? c : Number(word >= h)),
              w,
            ),
          )
          const b = shift(a.result, kind, 'right', a.nextCarry)
          assert.equal(b.result, bits)
          assert.equal(b.nextCarry, c)
        }
    }
  })
}
test('负十三算术右移', () =>
  assert.deepEqual(
    arithmetic.map(
      (kind, k) => shift(bin(encode(-13, 8)[k], 8), kind, 'right').result,
    ),
    ['10000110', '11111001', '11111001'],
  ))
