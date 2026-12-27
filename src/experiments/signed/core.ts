export function encode(x: number, w: number) {
  const half = 2 ** (w - 1)
  if (!Number.isInteger(x) || x < -half || x >= half)
    throw new RangeError('超出字长范围')
  if (x === -half) return [null, null, half, 0] as const
  return x < 0 || Object.is(x, -0)
    ? ([
        half - x,
        2 * half - 1 + x,
        x === 0 ? 0 : 2 * half + x,
        half + x,
      ] as const)
    : ([x, x, x, half + x] as const)
}
export function decode(n: number, w: number) {
  const half = 2 ** (w - 1)
  if (!Number.isInteger(n) || n < 0 || n >= 2 * half)
    throw new RangeError('无效位串')
  return n < half
    ? [n, n, n, n - half]
    : [-(n - half), -(2 * half - 1 - n), n - 2 * half, n - half]
}
export type Step = [
  value: number,
  kind: number,
  message: string,
  highlight?: number[],
  pivot?: number,
]
export function stages(x: number, w: number, quick: boolean): Step[] {
  const bin = (n: number) => n.toString(2).padStart(w, '0')
  const fmt = (n: number) => String(n).replace('-', '−')
  const [a, b, c] = encode(x, w)
  if (a === null)
    return [
      [
        c,
        2,
        '补码最小值没有同字长的原码或反码。最高位的权是 −2^(n−1)，其余位都是 0。',
      ],
    ]
  const s: Step[] = [
    [
      a,
      0,
      '先写原码。最高位表示符号，其余 ' +
        (w - 1) +
        ' 位写绝对值 ' +
        Math.abs(x) +
        '。',
      [0],
    ],
  ]
  if (x >= 0 && !Object.is(x, -0))
    return [
      ...s,
      [b, 1, '非负数的反码与原码相同。'],
      [c, 2, '补码也保持不变，无需取反或加一。'],
    ]
  if (quick) {
    if (x === 0) return [...s, [0, 2, '负零的数值位全为 0，补码统一写成全 0。']]
    let p = bin(a).lastIndexOf('1')
    return [
      ...s,
      [a, 0, '从右向左找到第一个 1，保留这一位和右侧所有位。', [], p],
      [
        c,
        2,
        '符号位不变。将标记左侧的数值位取反，得到补码。',
        Array.from({ length: p - 1 }, (_, j) => j + 1),
        p,
      ],
    ]
  }
  let n = a
  for (let j = 1; j < w; j++) {
    let d = 2 ** (w - 1 - j)
    n += bin(n)[j] === '1' ? -d : d
    s.push([
      n,
      j === w - 1 ? 1 : 4,
      '保留符号位，逐位取反。已完成 ' + j + ' / ' + (w - 1) + ' 位。',
      [j],
    ])
  }
  s.push([b, 1, '反码已写好。接下来从最低位开始加 1。', [w - 1]])
  for (let j = w - 1; j >= 0; j--) {
    let d = 2 ** (w - 1 - j)
    if (bin(n)[j] === '0') {
      s.push([
        n + d,
        2,
        '0 + 1 = 1，进位结束。得到 ' + fmt(x) + ' 的补码。',
        [j],
      ])
      break
    }
    n -= d
    s.push([
      n,
      j ? 4 : 2,
      j
        ? '1 + 1 = 10₂，本位写 0，向左进 1。'
        : '丢弃最高位之外的进位。补码只有一个零。',
      [j],
    ])
  }
  return s
}

export function offsetSteps(x: number, w: number): Step[] {
  const bias = 2 ** (w - 1)
  const [, , twos, offset] = encode(x, w)
  return [
    [twos, 2, '先写出补码。偏置值为 2^(' + w + '−1) = ' + bias + '。', [0]],
    [offset, 3, '翻转补码最高位，低 ' + (w - 1) + ' 位保持不变。', [0]],
    [
      offset,
      3,
      '验证移码的无符号值：' +
        x +
        ' + ' +
        bias +
        ' = ' +
        offset +
        '。正零和负零的移码相同。',
    ],
  ]
}
