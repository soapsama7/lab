import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate } from '../src/experiments/adder/core.ts'
for (const w of [4, 8, 16, 32]) {
  test(w + ' 位补码加减、三种溢出判断和标志位', () => {
    const m = 2 ** w,
      h = m / 2
    const values =
      w <= 8
        ? Array.from({ length: m }, (_, i) => i - h)
        : [-h, 1 - h, -1, 0, 1, h - 2, h - 1]
    for (const a of values)
      for (const b of values)
        for (const sub of [false, true]) {
          const r = calculate(a, b, w, sub)
          const exact = sub ? a - b : a + b
          const overflow = exact < -h || exact >= h
          const u = (exact + m) % m
          const ua = (a + m) % m,
            ub = (b + m) % m
          assert.equal(r.unsigned, u)
          assert.equal(r.signed, u < h ? u : u - m)
          assert.equal(r.bySign, overflow)
          assert.equal(r.byPair, overflow)
          assert.equal(r.byCarry, overflow)
          assert.equal(
            r.pair,
            exact < -h ? '10' : exact < 0 ? '11' : exact < h ? '00' : '01',
          )
          assert.deepEqual(r.flags, {
            OF: +overflow,
            CF: +(sub ? ua < ub : ua + ub >= m),
            SF: +(u >= h),
            ZF: +(u === 0),
          })
        }
  })
}
