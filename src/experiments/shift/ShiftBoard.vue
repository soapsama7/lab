<script setup lang="ts">
import { computed, ref, onBeforeUnmount, watch } from 'vue'
import { decode } from '../signed/core'
import { arithmetic, names, type Shift } from './core'
const props = defineProps<{ s: Shift; compact?: boolean }>()
defineEmits<{ flip: [index: number] }>()
const board = ref<HTMLElement>()
const fmt = (n: number) =>
  Object.is(n, -0) ? '−0' : String(n).replace('-', '−')
function value(bits: string) {
  const k = arithmetic.findIndex((a) => a === props.s.kind)
  const n = parseInt(bits, 2)
  return k < 0 ? n : decode(n, bits.length)[k]
}
const before = computed(() => value(props.s.bits))
const after = computed(() => value(props.s.result))
const left = computed(() => props.s.outIndex === props.s.start)
const through = computed(() => props.s.kind === 'carry')
const explanation = computed(() => {
  const s = props.s
  if (s.kind === 'carry')
    return '原 CF ' + s.carry + ' 补入空位，移出的 ' + s.out + ' 成为新 CF。'
  if (s.kind === 'rotate')
    return '移出的 ' + s.out + ' 绕回另一端，所有位都保留。'
  const exact = left.value ? before.value * 2 : before.value / 2
  const math =
    fmt(before.value) + (left.value ? ' × 2' : ' ÷ 2') + ' = ' + fmt(exact)
  if (s.overflow)
    return (
      math +
      '，超出表示范围。移位后的位串按本编码读作 ' +
      fmt(after.value) +
      '。'
    )
  if (s.inexact)
    return (
      math +
      '，' +
      (s.kind === 'twos' ? '向下' : '向零') +
      '取整得到 ' +
      fmt(after.value) +
      '。'
    )
  return math + '，结果可精确表示。'
})
let running: Animation[] = []
function cancel() {
  running.forEach((a) => a.cancel())
  running = []
}
watch(() => props.s, cancel)
onBeforeUnmount(cancel)
function animate() {
  cancel()
  const root = board.value
  if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    return
  const s = props.s
  const source = root.querySelectorAll<HTMLElement>('.source .cell')
  const target = root.querySelectorAll<HTMLElement>('.target .cell')
  function travel(from: HTMLElement, to: HTMLElement, wrap = false) {
    const a = from.getBoundingClientRect(),
      b = to.getBoundingClientRect()
    const x = a.left + a.width / 2 - b.left - b.width / 2,
      y = a.top + a.height / 2 - b.top - b.height / 2
    const translate = (dx: number, dy: number) =>
      'translate(' + dx + 'px,' + dy + 'px)'
    running.push(
      to.animate(
        [
          { transform: translate(x, y), opacity: 0 },
          {
            transform: translate(x * 0.94, y * 0.94),
            offset: 0.12,
            opacity: 1,
          },
          {
            transform: translate(x / 2, y / 2 + (wrap ? -18 : 0)),
            offset: 0.5,
          },
          { transform: 'translate(0,0)' },
        ],
        { duration: 880, easing: 'ease-in-out' },
      ),
    )
  }
  target.forEach((el, j) => {
    const idx =
      j < s.start ? j : j !== s.inIndex ? j + (left.value ? 1 : -1) : s.outIndex
    const edge = j === s.inIndex
    const origin =
      edge && !s.circular
        ? root.querySelector<HTMLElement>('.fill')!
        : edge && through.value
          ? root.querySelector<HTMLElement>('.source .cf')!
          : source[idx]
    travel(origin, el, edge && s.circular)
  })
  if (through.value)
    travel(
      source[s.outIndex],
      root.querySelector<HTMLElement>('.target .cf')!,
      true,
    )
  else if (!s.circular)
    travel(source[s.outIndex], root.querySelector<HTMLElement>('.out')!)
}
defineExpose({ animate })
</script>
<template>
  <section
    ref="board"
    :class="{ compact }"
    :style="{ '--count': Math.min(16, s.bits.length) }"
  >
    <div class="legend">
      <strong>{{ names[s.kind] }}</strong>
      <span v-if="!s.circular"
        >移出 <em class="out">{{ s.out }}</em>　补入
        <em class="fill">{{ s.fill }}</em></span
      >
      <span v-else>{{ through ? '经 CF 循环' : '首尾相接' }}</span>
      <span class="status" :class="{ warning: s.overflow || s.inexact }">{{
        s.overflow
          ? '左移溢出'
          : s.inexact
            ? '精度丢失'
            : s.circular
              ? '无丢位'
              : '精确'
      }}</span>
    </div>
    <div
      v-for="(word, r) in [s.bits, s.result]"
      :key="r"
      class="line"
      :class="r ? 'target' : 'source'"
    >
      <span>{{ r ? '移位后' : '移位前' }}</span>
      <div class="register">
        <component
          :is="!r && !compact ? 'button' : 'span'"
          v-if="through"
          class="cf"
          aria-label="进位标志 CF"
          @click="!r && !compact && $emit('flip', -1)"
          >CF {{ r ? s.nextCarry : s.carry }}</component
        >
        <div class="bits">
          <component
            :is="!r && !compact ? 'button' : 'span'"
            class="cell"
            v-for="(bit, j) in word"
            :key="j"
            :class="{
              sign: s.start && j === 0,
              edge: j === (r ? s.inIndex : s.outIndex),
              one: bit === '1',
            }"
            :aria-label="'第 ' + (word.length - 1 - j) + ' 位，' + bit"
            @click="!r && !compact && $emit('flip', j)"
            >{{ bit }}</component
          >
        </div>
      </div>
      <output>{{ fmt(r ? after : before) }}</output>
    </div>
    <p>{{ explanation }}</p>
  </section>
</template>
<style scoped>
section {
  border-top: 1px solid var(--rule);
  padding: 20px 0;
}
.legend,
.line,
.register {
  display: flex;
  align-items: center;
  gap: 14px;
}
.legend {
  font-size: 15px;
  color: var(--line);
  margin-bottom: 14px;
}
strong {
  font-size: 20px;
  color: var(--ink);
  font-weight: 400;
}
em {
  display: inline-block;
  font: 18px Georgia;
  color: var(--hot);
}
.status {
  margin-left: auto;
  font-weight: bold;
  letter-spacing: 2px;
}
.warning {
  color: var(--hot);
  border-bottom: 1px dotted;
}
.line {
  margin: 11px 0;
  font-size: 15px;
  color: var(--line);
}
.register {
  flex: 1;
  min-width: 0;
}
.bits {
  display: grid;
  grid-template-columns: repeat(var(--count), minmax(0, 1fr));
  gap: 5px;
  flex: 1;
}
.cell,
.cf {
  display: grid;
  place-items: center;
  min-height: 44px;
  font: 22px Georgia;
  border-radius: 4px;
  border: 1px solid var(--rule);
  color: var(--ink);
  background: var(--bg);
}
.cf {
  font-size: 15px;
  padding: 0 7px;
  border-style: dashed;
}
.one {
  background: color-mix(in srgb, var(--p) 30%, var(--bg));
}
.edge {
  border-color: var(--hot);
  color: var(--hot);
}
.target .edge {
  background: var(--hot);
  color: var(--bg);
}
.sign {
  box-shadow: inset 0 -3px var(--line);
}
button:hover {
  outline: 1px solid var(--hot);
}
output {
  width: 8em;
  text-align: right;
  font: 20px Georgia;
  color: var(--ink);
}
p {
  margin: 12px 0 0;
  color: var(--line);
  font-size: 15px;
}
.compact {
  padding: 12px 0;
}
.compact .cell {
  min-height: 30px;
  font-size: 18px;
}
.compact .legend,
.compact .line,
.compact p {
  margin: 5px 0;
}
@media (max-width: 850px) {
  .line {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 5px;
  }
  .register {
    grid-area: 2/1/3/3;
    gap: 4px;
  }
  .bits {
    grid-template-columns: repeat(min(8, var(--count)), minmax(0, 1fr));
    gap: 3px;
  }
  .cell {
    font-size: 18px;
    min-height: 36px;
  }
  .cf {
    padding: 0 3px;
    font-size: 13px;
  }
  .legend {
    gap: 7px;
    font-size: 13px;
  }
  strong {
    font-size: 16px;
  }
  output {
    font-size: 17px;
  }
  .status {
    letter-spacing: 0;
  }
}
</style>
