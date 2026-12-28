export type Kind = 'logical' | 'sign' | 'ones' | 'twos' | 'rotate' | 'carry'
export const names: Record<Kind, string> = {
  logical: '逻辑移位',
  sign: '原码',
  ones: '反码',
  twos: '补码',
  rotate: '小循环',
  carry: '带进位循环',
}
export const arithmetic = ['sign', 'ones', 'twos'] as const
export type Direction = 'left' | 'right'

// 教材中的算术移位固定符号位。溢出时保留移位后的位串，单独标明真值失效。
export function shift(
  bits: string,
  kind: Kind,
  direction: Direction,
  carry = 0,
) {
  const width = bits.length
  if (!/^[01]{2,32}$/.test(bits) || ![0, 1].includes(carry))
    throw RangeError('无效的位串或进位')
  const signed = kind === 'sign' || kind === 'ones' || kind === 'twos'
  const circular = kind === 'rotate' || kind === 'carry'
  const start = signed ? 1 : 0
  const left = direction === 'left'
  const outIndex = left ? start : width - 1
  const inIndex = left ? width - 1 : start
  const out = Number(bits[outIndex])
  const negative = bits[0] === '1'
  const fill =
    kind === 'carry'
      ? carry
      : kind === 'rotate'
        ? out
        : negative && (kind === 'ones' || (kind === 'twos' && !left))
          ? 1
          : 0
  const body = bits.slice(start)
  const result =
    bits.slice(0, start) +
    (left ? body.slice(1) + fill : fill + body.slice(0, -1))
  // 反码负数的无效低位是 1，补码左移则要求移出位与符号一致。
  const redundant =
    negative && (kind === 'ones' || (kind === 'twos' && left)) ? 1 : 0
  const lost = !circular && out !== redundant
  return {
    bits,
    result,
    kind,
    start,
    inIndex,
    outIndex,
    fill,
    out,
    carry,
    nextCarry: kind === 'carry' ? out : carry,
    circular,
    overflow: left && lost,
    inexact: !left && lost,
  }
}
export type Shift = ReturnType<typeof shift>
