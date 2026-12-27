<script setup lang="ts">
import { computed } from 'vue';
import { encode } from './core';
const props = defineProps<{ width: number; value: number }>();
const emit = defineEmits<{ select: [number] }>();
const bias = computed(() => 2 ** (props.width - 1));
const fmt = (v: number) =>
  Object.is(v, -0) ? '−0' : v === 0 ? '+0' : String(v).replace('-', '−');
const binary = (n: number) => n.toString(2).padStart(props.width, '0');
const rows = computed(() => {
  const h = bias.value;
  const count = props.width === 4 ? 16 : 7;
  const first = Math.max(
    -h,
    Math.min(h - count, props.value - Math.floor(count / 2)),
  );
  const values = Array.from({ length: count }, (_, i) => first + i);
  if (values.includes(0)) values.splice(values.indexOf(0), 0, -0);
  return values.map((v) => ({ v, codes: encode(v, props.width) }));
});
</script>
<template>
  <div class="axis">
    <div class="summary">
      <span
        >偏置值　2<sup>{{ width - 1 }}</sup> = {{ bias }}</span
      >
      <span
        >移码　{{ fmt(value) }} + {{ bias }} =
        <strong>{{ value + bias }}</strong></span
      >
    </div>
    <div class="ruler">
      <div class="marks" aria-hidden="true">
        <i v-for="i in width === 4 ? 16 : 17" :key="i" />
      </div>
      <input
        type="range"
        aria-label="真值数轴"
        :min="-bias"
        :max="bias - 1"
        :value="value"
        @input="
          emit('select', Number(($event.target as HTMLInputElement).value))
        "
      />
    </div>
    <div
      class="labels"
      :style="{ '--zero': (100 * bias) / (2 * bias - 1) + '%' }"
    >
      <button @click="emit('select', -bias)">−{{ bias }}</button
      ><button @click="emit('select', 0)">0</button
      ><button @click="emit('select', bias - 1)">{{ bias - 1 }}</button>
    </div>
    <div class="steps">
      <button :disabled="value === -bias" @click="emit('select', value - 1)">
        ← 减一</button
      ><span>真值　{{ fmt(value) }}</span
      ><button
        :disabled="value === bias - 1"
        @click="emit('select', value + 1)"
      >
        加一 →
      </button>
    </div>
    <p>补码与移码只有最高位不同。按无符号数读移码，真值越大，编码值越大。</p>
    <div class="scroll" tabindex="0" aria-label="编码对照表，可横向滚动">
      <table>
        <thead>
          <tr>
            <th>真值</th>
            <th v-for="n in ['原码', '反码', '补码', '移码']" :key="n">
              {{ n }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="{ v, codes } in rows"
            :key="fmt(v)"
            :class="{ chosen: Object.is(v, value) }"
            @click="emit('select', v)"
          >
            <th>
              <button :aria-pressed="Object.is(v, value)">{{ fmt(v) }}</button>
            </th>
            <td v-for="(code, k) in codes" :key="k">
              <template v-if="code !== null"
                ><b :class="{ emphasis: k >= 2 }">{{ binary(code)[0] }}</b
                >{{ binary(code).slice(1) }}</template
              >
              <span v-else aria-label="无法表示">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>
      原码和反码分别给 +0 和 −0
      留了位置。补码和移码都只有一个零，因此可以多表示一个负数 −{{ bias }}。
    </p>
  </div>
</template>
<style scoped>
.axis {
  min-width: 0;
  line-height: 1.6;
}
.summary,
.steps,
.labels,
.marks {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}
.summary {
  border-top: 1px solid var(--rule);
  padding-top: 15px;
  color: var(--line);
}
strong,
.steps span,
.emphasis {
  color: var(--hot);
}
.ruler {
  position: relative;
  margin: 16px 0 0;
  height: 36px;
}
.marks {
  position: absolute;
  inset: 0 9px;
  pointer-events: none;
}
i {
  height: 7px;
  width: 1px;
  background: var(--line);
}
i:nth-child(4n + 1),
i:last-child {
  height: 16px;
}
input {
  margin: 0;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background: transparent;
  appearance: none;
  cursor: ew-resize;
  accent-color: var(--hot);
}
input::-webkit-slider-runnable-track {
  height: 2px;
  background: var(--line);
}
input::-webkit-slider-thumb {
  appearance: none;
  height: 18px;
  width: 18px;
  border-radius: 50%;
  margin-top: -8px;
  background: var(--hot);
  box-shadow: 0 0 0 5px var(--soft);
}
input::-moz-range-track {
  background: var(--line);
  height: 2px;
}
input::-moz-range-thumb {
  background: var(--hot);
  border: 0;
  border-radius: 50%;
}
.labels button {
  min-height: 30px;
  font: 14px Georgia;
  color: var(--line);
}
.steps {
  margin: 12px auto;
  width: min(100%, 420px);
}
.steps button {
  padding: 6px;
}
button:hover {
  color: var(--hot);
}
button:disabled {
  opacity: 0.35;
}
p {
  font-size: 14px;
  color: var(--line);
}
.scroll {
  overflow: auto;
  scrollbar-width: thin;
}
table {
  width: 100%;
  border-spacing: 0;
  text-align: center;
  white-space: nowrap;
}
td,
th {
  border-bottom: 1px solid var(--rule);
  padding: 9px 12px;
  font-weight: 400;
}
thead th {
  position: sticky;
  top: 0;
  background: var(--bg);
  z-index: 2;
}
th:first-child {
  position: sticky;
  left: 0;
  background: var(--bg);
}
thead th:first-child {
  z-index: 3;
}
th button {
  display: inline-block;
  font: italic 17px Georgia;
  width: 100%;
}
td {
  font:
    16px Consolas,
    monospace;
  letter-spacing: 0.06em;
}
td b {
  font: inherit;
  margin-right: 0.12em;
}
.emphasis {
  font-weight: bold;
  background: var(--soft);
}
tbody tr {
  cursor: pointer;
}
tbody tr:hover {
  background: var(--soft);
}
.chosen,
.chosen th:first-child {
  background: color-mix(in srgb, var(--p) 35%, var(--bg));
}
.chosen th {
  box-shadow: inset 3px 0 var(--hot);
}
@media (max-width: 600px) {
  td,
  th {
    padding: 9px 5px;
  }
  td {
    font-size: 13px;
    letter-spacing: 0;
  }
  .summary {
    font-size: 14px;
    gap: 6px;
  }
  .steps {
    font-size: 14px;
  }
}
.labels {
  position: relative;
  margin: 0 9px;
}
.labels button:nth-child(2) {
  position: absolute;
  left: var(--zero);
  transform: translateX(-50%);
}
@media (prefers-reduced-motion: no-preference) {
  tbody tr,
  tbody th {
    transition: background-color 0.16s;
  }
  .chosen .emphasis {
    animation: highlight 0.38s ease-out;
  }
  @keyframes highlight {
    from {
      background: var(--hot);
      color: var(--bg);
    }
  }
}
</style>
