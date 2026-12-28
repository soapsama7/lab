<script setup lang="ts">
import { computed, ref, onUnmounted, watch, nextTick } from 'vue'
import { calculate } from './core'
const width = ref(8),
  a = ref('37'),
  b = ref('-13'),
  sub = ref(false)
const progress = ref(8),
  timer = ref<number>(),
  grid = ref<HTMLElement>()
const examples = [
  { title: '进位但不溢出', a: 37, b: -13, sub: false },
  { title: '正溢出', a: 100, b: 60, sub: false },
  { title: '负溢出', a: -100, b: 60, sub: true },
  { title: '发生借位', a: 3, b: 5, sub: true },
  { title: '结果为零', a: 7, b: 7, sub: true },
  { title: '减去最小数', a: 0, b: -128, sub: true },
]
const half = computed(() => 2 ** (width.value - 1))
const parse = (v: string) => Number(v.trim().replace('−', '-'))
const result = computed(() => {
  const valid = [a.value, b.value].every(
    (v) =>
      /^[+-]?\d+$/.test(v.trim().replace('−', '-')) &&
      parse(v) >= -half.value &&
      parse(v) < half.value,
  )
  return valid
    ? calculate(parse(a.value), parse(b.value), width.value, sub.value)
    : null
})
const done = computed(() => progress.value === width.value)
const step = computed(() => result.value?.steps[progress.value - 1])
const pairText: Record<string, string> = {
  '00': '非负，未溢出',
  '11': '负数，未溢出',
  '01': '正溢出',
  '10': '负溢出',
}
const flagNames = computed(() => ({
  OF: '有符号溢出',
  CF: sub.value ? '借位' : '进位',
  SF: '结果符号',
  ZF: '结果为零',
}))
const fmt = (n: number) => String(n).replace('-', '−')
function stop() {
  window.clearInterval(timer.value)
  timer.value = undefined
}
onUnmounted(stop)
function change(i: number) {
  progress.value = i
  nextTick(() => {
    const box = grid.value
    if (!box) return
    const focus = box.querySelector<HTMLElement>('.digits .current')
    if (!focus) {
      box.scrollLeft = box.scrollWidth
      return
    }
    const delta =
      focus.getBoundingClientRect().x - box.getBoundingClientRect().x
    if (delta < 98 || delta > box.clientWidth - 50)
      box.scrollLeft += delta - box.clientWidth * 0.6
  })
}
function jump(i: number) {
  stop()
  change(i)
}
watch([width, a, b, sub], () => jump(width.value), { flush: 'sync' })
function play() {
  if (timer.value !== undefined) return stop()
  if (done.value) change(0)
  timer.value = window.setInterval(() => {
    change(progress.value + 1)
    if (done.value) stop()
  }, 850)
}
function useExample(e: (typeof examples)[number]) {
  width.value = 8
  a.value = String(e.a)
  b.value = String(e.b)
  sub.value = e.sub
  jump(8)
}
function resize(n: number) {
  width.value = n
  if (!result.value) {
    a.value = '3'
    b.value = '-1'
  }
}
function flip(row: 'A' | 'B', i: number) {
  if (!result.value) return
  const bits = result.value[row]
  const changed =
    bits.slice(0, i) + (bits[i] === '1' ? '0' : '1') + bits.slice(i + 1)
  const n = parseInt(changed, 2)
  const field = row === 'A' ? a : b
  field.value = String(n >= half.value ? n - 2 * half.value : n)
}
</script>
<template>
  <div role="main" class="adder">
    <div class="hero">
      <div class="kicker">
        <i>Experiment　03</i>　／　第二章　数据的表示和运算
      </div>
      <h1>补码加减与溢出判断</h1>
      <small>Binary Arithmetic　・　加減算</small>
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
          ± 03
        </text>
      </svg>
    </div>

    <div class="bar">
      <div class="inputs" :class="{ wide: width === 32 }">
        <label
          >A<input v-model="a" maxlength="13" aria-label="操作数 A"
        /></label>
        <div class="choices">
          <button :aria-pressed="!sub" @click="sub = false">＋</button
          ><button :aria-pressed="sub" @click="sub = true">−</button>
        </div>
        <label
          >B<input v-model="b" maxlength="13" aria-label="操作数 B"
        /></label>
      </div>
      <div class="choices">
        <small>字长</small
        ><button
          v-for="w in [4, 8, 16, 32]"
          :key="w"
          :aria-pressed="width === w"
          @click="resize(w)"
        >
          {{ w }} 位
        </button>
      </div>
    </div>
    <div class="presets">
      <button v-for="e in examples" :key="e.title" @click="useExample(e)">
        {{ e.title }}
      </button>
    </div>
    <p v-if="!result" role="alert">
      请为 A 和 B 输入 −{{ half }} 到 {{ half - 1 }} 之间的整数。
    </p>
    <template v-else>
      <div class="lead">
        <strong>{{ sub ? 'A − B = A + ~B + 1' : 'A + B' }}</strong>
        <span>{{
          sub
            ? '先将 B 的每一位取反，再把最低位的输入进位置为 1。'
            : '最低位从进位 0 开始。点击 A 或 B 的任意一位可翻转它。'
        }}</span>
      </div>
      <div ref="grid" class="scroll" tabindex="0" aria-label="逐位加法竖式">
        <div class="paper" :style="{ '--n': width }">
          <div class="digits carry">
            <span>进位</span
            ><i
              v-for="i in width + 1"
              :key="i"
              :class="{ current: i === width - progress + 1 }"
              >{{
                width + 1 - i > progress
                  ? '·'
                  : i === width + 1
                    ? Number(sub)
                    : result.steps[width - i].cout
              }}</i
            >
          </div>
          <div
            v-for="row in ['A', 'B'] as const"
            :key="row"
            class="digits"
            :class="{ muted: row === 'B' && sub }"
          >
            <span>{{ row }}</span><i>{{ row === 'B' && !sub ? '＋' : '' }}</i>
            <button
              v-for="(bit, j) in result[row]"
              :key="j"
              :class="{ current: step?.index === j && !(sub && row === 'B') }"
              :aria-label="row + ' 第 ' + (width - 1 - j) + ' 位，' + bit"
              @click="flip(row, j)"
            >
              {{ bit }}
            </button>
          </div>
          <div v-if="sub" class="digits">
            <span>~B</span><i>＋</i
            ><i
              v-for="(bit, j) in result.operand"
              :key="j"
              :class="{ current: step?.index === j }"
              >{{ bit }}</i
            >
          </div>
          <div class="digits sum">
            <span>结果</span><i /><i
              v-for="(bit, j) in result.result"
              :key="j"
              :class="{ current: step?.index === j }"
              >{{ width - j <= progress ? bit : '·' }}</i
            >
          </div>
        </div>
      </div>
      <div class="controls">
        <i>{{ progress }} / {{ width }}</i>
        <button :disabled="progress === 0" @click="jump(progress - 1)">
          ← 上一步
        </button>
        <button class="primary" @click="play">
          {{ timer ? '暂停' : done ? '▷ 逐位演示' : '▷ 继续' }}
        </button>
        <button :disabled="done" @click="jump(progress + 1)">下一步 →</button>
        <button @click="jump(done ? 0 : width)">
          {{ done ? '回到起点' : '看结果' }}
        </button>
      </div>
      <p class="detail" aria-live="polite">
        <template v-if="step"
          >第 {{ progress - 1 }} 位　{{ result.A[step.index] }} +
          {{ result.operand[step.index] }} + {{ step.cin }}（进位）=
          {{ step.cout }}{{ step.bit }}₂　写 {{ step.bit }}，向左进
          {{ step.cout }}。</template
        ><template v-else
          >从最右侧第 0 位开始，输入进位为 {{ Number(sub) }}。</template
        >
      </p>
      <template v-if="done">
        <div class="answer">
          <strong>数学结果 {{ fmt(result.exact) }}</strong
          ><span>{{ width }} 位补码读作 {{ fmt(result.signed) }}</span
          ><span>无符号读作 {{ result.unsigned }}</span
          ><em>{{ pairText[result.pair] }}</em>
        </div>
        <h2>三种溢出判断</h2>
        <div class="methods">
          <div>
            <small>01　单符号位</small
            ><strong
              >A {{ result.A[0] }}　B {{ result.B[0] }}　结果
              {{ result.result[0] }}　{{
                result.bySign ? '溢出' : '未溢出'
              }}</strong
            >{{ sub ? '异号相减' : '同号相加' }}，且结果与 A 异号时溢出。
          </div>
          <div>
            <small>02　双符号位</small
            ><strong>{{ result.pair }}　{{ pairText[result.pair] }}</strong
            >符号扩展一位后运算。01 正溢出，10 负溢出，00 和 11 均未溢出。
          </div>
          <div>
            <small>03　进位异或</small
            ><strong
              >{{ step?.cin }} ⊕ {{ step?.cout }} = {{ result.flags.OF }}　{{
                result.byCarry ? '溢出' : '未溢出'
              }}</strong
            >符号位的输入进位和输出进位不同时溢出。
          </div>
        </div>
        <h2>标志寄存器</h2>
        <div class="flags">
          <div v-for="(label, key) in flagNames" :key="key">
            <strong :class="{ lit: result.flags[key] }"
              >{{ key }}　{{ result.flags[key] }}</strong
            >{{ label }}
          </div>
        </div>
        <p>
          无符号运算　{{ parseInt(result.A, 2) }} {{ sub ? '−' : '+' }}
          {{ parseInt(result.B, 2) }} =
          {{
            parseInt(result.A, 2) + (sub ? -1 : 1) * parseInt(result.B, 2)
          }}。{{
            sub
              ? '采用借位记 1 的约定，CF = 1 − 最高位输出进位'
              : 'CF 等于最高位输出进位'
          }}，OF 单独判断有符号溢出。
        </p>
      </template>
    </template>
    <footer>
      <a href="#/">← 学科索引</a
      ><button @click="useExample(examples[0])">↺　恢复示例</button>
    </footer>
  </div>
</template>
<style scoped>
.adder {
  width: min(100%, 1120px);
  margin: auto;
  line-height: 1.65;
  --rule: color-mix(in srgb, var(--line) 30%, transparent);
  --soft: color-mix(in srgb, var(--p) 24%, transparent);
}
.hero {
  position: relative;
  padding: 12px 0 30px;
}
.hero svg {
  position: absolute;
  right: 0;
  top: 0;
  width: 26%;
  height: 100%;
  color: var(--line);
}
h1 {
  font-size: clamp(30px, 4vw, 56px);
  border: none;
  margin: 4px 0;
}
.kicker,
em,
.carry,
.detail,
[role='alert'] {
  color: var(--hot);
}
.bar,
.inputs,
.choices,
.presets,
.controls,
.answer,
.lead,
footer {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
}
.bar,
.lead,
footer {
  justify-content: space-between;
}
.bar,
.lead,
.answer,
footer {
  border-top: 1px solid var(--rule);
  padding: 16px 0;
}
.inputs label {
  display: flex;
  align-items: center;
  gap: 8px;
  font: italic 18px Georgia;
}
input {
  font: 24px Georgia;
  color: inherit;
  background: none;
  text-align: center;
  border: none;
  border-bottom: 1px solid var(--line);
  width: 12ch;
  max-width: 22vw;
}
.choices {
  gap: 2px;
}
.choices button,
.primary {
  border-radius: 24px;
  padding: 5px 12px;
}
[aria-pressed='true'],
.primary,
.lit {
  background: var(--ink);
  color: var(--bg);
}
.presets,
.lead span,
p,
.methods,
.flags {
  font-size: 15px;
  color: var(--line);
}
.presets {
  padding-bottom: 18px;
}
.presets button {
  border-bottom: 1px solid var(--rule);
}
button:hover {
  box-shadow: 0 2px var(--hot);
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
.scroll {
  overflow-x: auto;
  scrollbar-width: thin;
}
.paper {
  min-width: calc(60px + (var(--n) + 1) * 32px);
}
.digits {
  display: grid;
  grid-template-columns: 50px repeat(calc(var(--n) + 1), minmax(0, 1fr));
  text-align: center;
  align-items: center;
  gap: 4px;
  margin: 5px 0;
}
.digits span {
  position: sticky;
  left: 0;
  background: var(--bg);
  font-size: 15px;
}
.digits i,
.digits button {
  font: 22px/38px Georgia;
  justify-content: center;
  border-radius: 4px;
}
.digits button {
  background: var(--soft);
}
.carry i {
  font: italic 17px/30px Georgia;
}
.muted {
  opacity: 0.65;
}
.sum {
  border-top: 1px solid var(--line);
  padding-top: 6px;
}
.digits .current {
  color: var(--hot);
  box-shadow: inset 0 -2px var(--hot);
}
.sum .current {
  background: var(--hot);
  color: var(--bg);
}
.controls {
  margin: 15px 0;
}
.controls i {
  margin-right: auto;
}
strong {
  font-size: 19px;
  font-weight: 400;
  color: var(--ink);
}
.answer {
  gap: 24px;
}
.answer em {
  margin-left: auto;
}
h2 {
  font-size: 22px;
  font-weight: 400;
  margin: 18px 0 10px;
}
.methods,
.flags {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 22px;
}
.methods div,
.flags div {
  border-top: 1px solid var(--rule);
  padding: 12px 0;
}
.methods strong {
  display: block;
  margin: 8px 0;
}
.flags {
  grid-template-columns: repeat(4, 1fr);
}
.flags strong {
  display: inline-block;
  padding: 2px 8px;
  margin-right: 9px;
  border: 1px solid var(--line);
  border-radius: 3px;
  font: 17px Georgia;
}
footer {
  margin-top: 26px;
  font-size: 14px;
}
@media (max-width: 800px) {
  .hero svg {
    display: none;
  }
  .methods {
    grid-template-columns: 1fr;
    gap: 2px;
  }
  .flags {
    grid-template-columns: 1fr 1fr;
    gap: 5px;
  }
  .flags strong {
    display: block;
    width: fit-content;
  }
  .inputs,
  .controls,
  .answer {
    gap: 9px;
    font-size: 14px;
  }
  .choices button,
  .primary {
    padding: 5px 9px;
  }
  .controls i {
    width: 100%;
  }
  .answer em {
    margin-left: 0;
  }
  .paper {
    min-width: calc(41px + (var(--n) + 1) * 29px);
  }
  .digits {
    grid-template-columns: 36px repeat(calc(var(--n) + 1), minmax(0, 1fr));
    gap: 2px;
  }
  .digits i,
  .digits button {
    font-size: 18px;
  }
  input {
    font-size: 18px;
  }
  .presets {
    gap: 10px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .digits .current {
    animation: mark 0.34s ease-out;
  }
  @keyframes mark {
    from {
      transform: translateY(5px);
    }
  }
}
@media (max-width: 620px) {
  .wide {
    flex-direction: column;
    align-items: start;
  }
  .wide input {
    max-width: 60vw;
  }
}
</style>
