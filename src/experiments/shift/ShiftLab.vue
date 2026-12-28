<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import ShiftBoard from './ShiftBoard.vue'
import { encode, decode } from '../signed/core'
import { shift, names, arithmetic, type Kind, type Direction } from './core'
const width = ref(8),
  text = ref('-13'),
  carry = ref(0)
const compare = ref(false),
  kind = ref<Kind>('twos'),
  direction = ref<Direction>('right')
const boards = ref<InstanceType<typeof ShiftBoard>[]>([])
const signed = computed(
  () => compare.value || arithmetic.some((k) => k === kind.value),
)
const bound = computed(() => 2 ** (width.value - 1))
const min = computed(() =>
  !signed.value
    ? 0
    : compare.value || kind.value === 'twos'
      ? -bound.value
      : 1 - bound.value,
)
const max = computed(() =>
  signed.value ? bound.value - 1 : bound.value * 2 - 1,
)
const num = computed(() => Number(text.value.trim().replace('−', '-')))
const valid = computed(
  () =>
    /^[+-]?\d+$/.test(text.value.trim().replace('−', '-')) &&
    num.value >= min.value &&
    num.value <= max.value,
)
const choices: Kind[] = ['logical', ...arithmetic, 'rotate', 'carry']
const label = (n: number) => (Object.is(n, -0) ? '-0' : String(n))
const word = (x: number, k: Kind) => {
  const idx = arithmetic.findIndex((a) => a === k)
  const n = idx < 0 ? x : encode(x, width.value)[idx]
  return n === null ? null : n.toString(2).padStart(width.value, '0')
}
const results = computed(() => {
  if (!valid.value) return []
  const kinds = compare.value ? arithmetic : [kind.value]
  return kinds.map((k) => {
    const bits = word(num.value, k)
    return {
      k,
      s: bits === null ? null : shift(bits, k, direction.value, carry.value),
    }
  })
})
const rule = computed(() => {
  if (compare.value)
    return direction.value === 'right'
      ? '三种编码从同一个真值出发，符号位固定。注意负奇数右移时的取整方向。'
      : '符号位固定。原码和补码左移补 0，反码左移补符号位。观察哪些结果超出表示范围。'
  switch (kind.value) {
    case 'sign':
      return '原码固定符号位，左移和右移都在空位补 0。'
    case 'ones':
      return '反码固定符号位，空位补入符号位的值。'
    case 'twos':
      return '补码固定符号位，左移补 0，右移补符号位。'
    case 'logical':
      return '按无符号数解读，全部位一起移动，空位补 0。'
    case 'rotate':
      return '全部位一起旋转，移出的位从另一端进入。'
    case 'carry':
      return '把 CF 作为额外的一位参加循环。点击移位前的 CF 可以切换它。'
  }
})
function replay() {
  boards.value.forEach((b) => b.animate())
}
function setValue(v: number) {
  text.value = label(v)
  nextTick(replay)
}
function selectKind(k: Kind) {
  const old = results.value[0]?.s?.bits
  const wasSigned = signed.value
  kind.value = k
  if (!valid.value || wasSigned !== signed.value) {
    if (old && wasSigned && !signed.value) text.value = String(parseInt(old, 2))
    else if (old && !wasSigned && signed.value)
      text.value = label(decodeWord(old))
    else text.value = String(min.value)
  }
  nextTick(replay)
}
function switchMode(v: boolean) {
  if (v === compare.value) return
  if (v && !signed.value) selectKind('twos')
  compare.value = v
  if (!valid.value) text.value = String(min.value)
  nextTick(replay)
}
function setWidth(w: number) {
  if (w === width.value) return
  width.value = w
  if (!valid.value)
    text.value = String(signed.value ? Math.max(min.value, -13) : max.value - 2)
  nextTick(replay)
}
function chooseDirection(d: Direction) {
  direction.value = d
  nextTick(replay)
}
function decodeWord(bits: string) {
  const i = arithmetic.findIndex((a) => a === kind.value)
  const n = parseInt(bits, 2)
  return i < 0 ? n : decode(n, width.value)[i]
}
function flip(i: number) {
  if (i === -1) {
    carry.value = 1 - carry.value
    nextTick(replay)
    return
  }
  const bits = results.value[0]?.s?.bits
  if (!bits) return
  setValue(
    decodeWord(
      bits.slice(0, i) + (bits[i] === '0' ? '1' : '0') + bits.slice(i + 1),
    ),
  )
}
function advance() {
  const s = results.value[0]?.s
  if (!s) return
  carry.value = s.nextCarry
  setValue(decodeWord(s.result))
}
function sample(v: number, d: Direction) {
  width.value = 8
  if (!signed.value) kind.value = 'twos'
  direction.value = d
  carry.value = 0
  setValue(v)
}
function reset() {
  kind.value = 'twos'
  compare.value = false
  sample(-13, 'right')
}
</script>
<template>
  <div role="main" class="lab">
    <div class="hero">
      <div class="kicker"><i>Experiment　02</i>　／　第二章　数据的表示和运算</div>
      <h1>移位运算</h1>
      <small>Bit Shifts　・　シフト演算</small>
      <svg viewBox="0 0 300 160" aria-hidden="true">
        <g stroke="currentColor" fill="none" opacity=".65">
          <circle cx="155" cy="80" r="70" />
          <ellipse
            cx="155"
            cy="80"
            rx="143"
            ry="32"
            stroke-dasharray="3 3"
            transform="rotate(-17 155 80)"
          />
        </g>
        <circle cx="97" cy="40" r="19" fill="var(--p)" />
        <circle cx="225" cy="80" r="6" fill="var(--planet)" />
        <path
          fill="var(--moon)"
          d="M202 6Q203 19 216 20Q203 21 202 34Q201 21 188 20Q201 19 202 6"
        />
        <text
          x="155"
          y="96"
          text-anchor="middle"
          font-size="46"
          fill="var(--ink)"
          transform="rotate(-8 155 80)"
          font-style="italic"
        >
          01 →
        </text>
      </svg>
    </div>

    <div class="tabs">
      <button
        v-for="(name, i) in ['自由实验', '同步对照']"
        :key="name"
        :aria-pressed="compare === !!i"
        @click="switchMode(!!i)"
      >
        <i>0{{ i + 1 }}</i
        >{{ name }}
      </button>
    </div>
    <div class="bar">
      <label
        >{{ signed ? '真值' : '无符号值'
        }}<input
          v-model="text"
          maxlength="13"
          :aria-invalid="!valid"
          @keydown.esc="reset"
      /></label>
      <div class="choices">
        <small>字长</small
        ><button
          v-for="n in [4, 8, 16, 32]"
          :key="n"
          :aria-pressed="width === n"
          @click="setWidth(n)"
        >
          {{ n }} 位
        </button>
      </div>
    </div>
    <div class="presets">
      <button @click="sample(-13, 'right')">负奇数右移</button
      ><button @click="sample(-12, 'right')">负偶数右移</button
      ><button @click="sample(65, 'left')">左移溢出</button
      ><button @click="setValue(min)">最小值</button
      ><button @click="setValue(max)">最大值</button>
    </div>
    <div v-if="!compare" class="choices kinds">
      <button
        v-for="k in choices"
        :key="k"
        :aria-pressed="kind === k"
        @click="selectKind(k)"
      >
        {{ names[k] }}
      </button>
    </div>
    <div class="actions">
      <div class="choices">
        <button
          :aria-pressed="direction === 'left'"
          @click="chooseDirection('left')"
        >
          ← 左移</button
        ><button
          :aria-pressed="direction === 'right'"
          @click="chooseDirection('right')"
        >
          右移 →
        </button>
      </div>
      <button class="primary" :disabled="!valid" @click="replay">
        ▷ 演示一位
      </button>
      <button v-if="!compare" :disabled="!valid" @click="advance">
        接着移一位 →
      </button>
    </div>
    <p v-if="!valid" role="alert">请输入 {{ min }} 到 {{ max }} 之间的整数。</p>
    <template v-else>
      <p class="rule">{{ rule }}</p>
      <template v-for="row in results" :key="row.k">
        <ShiftBoard
          v-if="row.s"
          ref="boards"
          :s="row.s"
          :compact="compare"
          @flip="flip"
        />
        <p v-else class="missing">
          {{ names[row.k] }}　{{ text }} 超出 {{ width }} 位{{
            names[row.k]
          }}的表示范围。
        </p>
      </template>
      <p class="hint" v-if="!compare">
        点击移位前的位可翻转数位。细线标记移出位，实色标记补入位。
      </p>
    </template>
    <footer>
      <a href="#/">← 学科索引</a><button @click="reset">↺　恢复示例</button>
    </footer>
  </div>
</template>
<style scoped>
.lab {
  --rule: color-mix(in srgb, var(--ink) 24%, transparent);
  --soft: color-mix(in srgb, var(--ink) 6%, transparent);
  width: min(100%, 1120px);
  margin: auto;
  line-height: 1.6;
}
button,
input {
  font: inherit;
  color: inherit;
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
}
button:hover {
  color: var(--hot);
}
button:focus-visible,
input:focus-visible {
  outline: 2px solid var(--hot);
  outline-offset: 2px;
}
header,
footer,
.tabs,
.flex,
.bar,
.row,
.controls,
.choices {
  display: flex;
  align-items: center;
  gap: 18px;
}
header,
footer,
.bar {
  justify-content: space-between;
}
.hero {
  position: relative;
  padding: 32px 0 40px;
}
h1 {
  border: 0;
  font-size: clamp(31px, 4.3vw, 57px);
  font-weight: 400;
  letter-spacing: 0.05em;
  margin: 6px 0;
  line-height: 1.4;
}
small,
.note,
footer {
  font-size: 14px;
  color: var(--line);
}
.kicker {
  letter-spacing: 0.12em;
  color: var(--hot);
}
.hero svg {
  position: absolute;
  width: 27%;
  height: 100%;
  right: 0;
  top: 0;
  color: var(--line);
}
.tabs {
  border-bottom: 1px solid;
  gap: 42px;
}
.tabs button {
  padding: 11px 0;
  font-size: 18px;
  letter-spacing: 0.06em;
}
.tabs i {
  font-size: 14px;
  margin-right: 9px;
}
.tabs [aria-pressed='true'] {
  box-shadow: 0 3px var(--hot);
  color: var(--hot);
  font-weight: bold;
}
.bar {
  padding: 26px 0 19px;
  flex-wrap: wrap;
  gap: 12px;
}
.choices {
  gap: 5px;
}
.choices button,
.controls button {
  padding: 5px 14px;
  border-radius: 30px;
}
.choices [aria-pressed='true'],
.primary {
  background: var(--ink);
  color: var(--bg);
}
.primary:hover {
  background: var(--hot);
  color: var(--bg);
}

.bar label,
.presets,
.actions,
.kinds {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.bar input {
  font: 28px Georgia;
  color: inherit;
  border-bottom: 1px solid var(--line);
  max-width: 62vw;
  width: 12ch;
  text-align: center;
  cursor: text;
}
.presets,
.rule,
.hint,
.missing {
  font-size: 14px;
  color: var(--line);
}
.presets button {
  text-decoration: underline;
  text-underline-offset: 5px;
  text-decoration-color: var(--rule);
}
.kinds {
  margin: 22px 0 12px;
  border-top: 1px solid var(--rule);
  padding-top: 16px;
  gap: 6px;
}
.actions {
  margin: 15px 0;
  gap: 12px;
}
.actions .choices {
  margin-right: auto;
}
.primary {
  padding: 6px 15px;
  border-radius: 24px;
}
button:disabled {
  opacity: 0.5;
  cursor: default;
}
footer {
  margin-top: 30px;
  padding-top: 18px;
}
[role='alert'] {
  color: var(--hot);
}
.hero {
  padding: 15px 0 25px;
}
.bar {
  padding: 19px 0 13px;
}
@media (max-width: 760px) {
  .hero svg {
    display: none;
  }
  .bar {
    gap: 10px;
  }
  .choices button,
  .primary {
    padding: 6px 9px;
    font-size: 14px;
  }
  .actions {
    gap: 7px;
    font-size: 14px;
  }
  .tabs {
    gap: 20px;
  }
  .tabs button {
    font-size: 16px;
  }
  .tabs i {
    margin-right: 4px;
  }
  .presets {
    gap: 10px;
  }
  .hero h1 {
    font-size: 38px;
  }
  .kinds {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
  }
  .kinds button {
    justify-content: center;
  }
  .actions .choices {
    width: 100%;
  }
  .actions .choices button {
    flex: 1;
    justify-content: center;
  }
}
</style>
