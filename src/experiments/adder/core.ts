export function calculate(
  a: number,
  b: number,
  width: number,
  subtract: boolean,
) {
  if (![4, 8, 16, 32].includes(width)) throw RangeError('字长无效')
  const mod = 2 ** width,
    half = mod / 2
  if ([a, b].some((x) => !Number.isInteger(x) || x < -half || x >= half))
    throw RangeError('操作数超出范围')
  const bits = (x: number) =>
    (x < 0 ? x + mod : x).toString(2).padStart(width, '0')
  const A = bits(a),
    B = bits(b)
  const operand = subtract
    ? [...B].map((d) => (d === '0' ? '1' : '0')).join('')
    : B
  let carry = Number(subtract),
    result = ''
  const steps = []
  for (let i = width - 1; i >= 0; i--) {
    const total = Number(A[i]) + Number(operand[i]) + carry
    steps.push({
      index: i,
      cin: carry,
      cout: Math.floor(total / 2),
      bit: total % 2,
    })
    result = String(total % 2) + result
    carry = Math.floor(total / 2)
  }
  const unsigned = parseInt(result, 2)
  const signed = unsigned >= half ? unsigned - mod : unsigned
  const final = steps[width - 1]
  // 将两个操作数各自符号扩展一位，再算这一列，保留低两位符号。
  const pair =
    String((Number(A[0]) + Number(operand[0]) + carry) % 2) + result[0]
  const bySign =
    (subtract ? A[0] !== B[0] : A[0] === B[0]) && result[0] !== A[0]
  const byPair = pair[0] !== pair[1]
  const byCarry = final.cin !== final.cout
  return {
    A,
    B,
    operand,
    steps,
    result,
    unsigned,
    signed,
    exact: subtract ? a - b : a + b,
    pair,
    bySign,
    byPair,
    byCarry,
    flags: {
      OF: Number(byCarry),
      CF: subtract ? 1 - carry : carry,
      SF: Number(result[0]),
      ZF: Number(unsigned === 0),
    },
  }
}
