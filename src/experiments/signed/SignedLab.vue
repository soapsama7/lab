<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue';
import { encode, decode, stages, offsetSteps } from './core';
import CodeAxis from './CodeAxis.vue';
const modes = ['自由实验', '分步演示', '同码异读', '数轴对照'];
const names = ['原码', '反码', '补码', '移码', '中间值', '位串'];
const english = [
  'Sign–magnitude',
  'Ones’ complement',
  'Two’s complement',
  'Offset binary',
  'Working bits',
  'Bit pattern',
];
const width = ref(8),
  x = ref(-13),
  raw = ref(128),
  mode = ref(0),
  step = ref(0),
  method = ref(0);
const half = computed(() => 2 ** (width.value - 1));
const codes = computed(() => encode(x.value, width.value));
const readings = computed(() => [raw.value, ...decode(raw.value, width.value)]);
const steps = computed(() =>
  method.value === 2
    ? offsetSteps(x.value, width.value)
    : stages(x.value, width.value, method.value === 1),
);
const current = computed(() => steps.value[step.value]);
const last = computed(() => steps.value.length - 1);
const rows = computed(() =>
  mode.value === 2
    ? [{ n: raw.value, k: 5 }]
    : mode.value === 1
      ? [{ n: current.value[0], k: current.value[1] }]
      : codes.value.map((n, k) => ({ n, k })),
);
const fmt = (n: number) =>
  Object.is(n, -0) ? '−0' : String(n).replace('-', '−');
const bin = (n: number) => n.toString(2).padStart(width.value, '0');
const presets = computed<[number, string][]>(() =>
  mode.value === 2
    ? [
        [half.value, '只置最高位'],
        [half.value * 2 - 1, '全部置 1'],
        [0, '全部清零'],
        [codes.value[2], '读当前补码'],
        [codes.value[3], '读当前移码'],
      ]
    : [
        [0, '+0'],
        [-0, '−0'],
        [half.value - 1, '最大值'],
        [1 - half.value, '原码最小'],
        [-half.value, '补码最小'],
        [width.value === 4 ? -4 : -12, '连续进位'],
      ],
);
const input = ref('-13'),
  error = ref('');
const timer = ref<number>();
function stop() {
  window.clearInterval(timer.value);
  timer.value = undefined;
}
onUnmounted(stop);
function move(i: number) {
  stop();
  step.value = i;
}
function play() {
  if (timer.value !== undefined) return stop();
  if (step.value === last.value) step.value = 0;
  timer.value = window.setInterval(() => {
    step.value++;
    if (step.value >= last.value) stop();
  }, 720);
}
function refresh() {
  move(0);
  error.value = '';
  input.value =
    mode.value === 2 ? bin(raw.value) : fmt(x.value).replace('−', '-');
}
function changeWidth(n: number) {
  width.value = n;
  if (x.value < -half.value || x.value >= half.value)
    x.value = -Math.min(13, half.value - 1);
  raw.value = half.value;
  refresh();
}
function reset() {
  x.value = -13;
  method.value = 0;
  changeWidth(8);
}
function set(n: number) {
  if (mode.value === 2) raw.value = n;
  else x.value = n;
  refresh();
}
function edit() {
  move(0);
  const text = input.value.trim().replace('−', '-');
  error.value = '';
  if (mode.value === 2) {
    if (text.length !== width.value || !/^[01]+$/.test(text)) {
      error.value = '请输入 ' + width.value + ' 位 0 或 1。';
      return;
    }
    raw.value = parseInt(text, 2);
  } else {
    if (
      !/^[+-]?[0-9]+$/.test(text) ||
      +text < -half.value ||
      +text >= half.value
    ) {
      error.value =
        '请输入 −' + half.value + ' 到 ' + (half.value - 1) + ' 的整数。';
      return;
    }
    x.value = Number(text);
  }
}
function flip(k: number, j: number) {
  if (mode.value === 1) return;
  const n = mode.value === 2 ? raw.value : codes.value[k];
  if (n == null) return;
  const d = 2 ** (width.value - 1 - j);
  const v = n + (bin(n)[j] === '1' ? -d : d);
  set(mode.value === 2 ? v : decode(v, width.value)[k]);
}
</script>
<template>
  <div
    role="main"
    class="lab"
    :class="{ dense: width > 8 }"
    :style="{ '--cols': Math.min(16, width) }"
  >
    <div class="hero">
      <div class="kicker"><i>Experiment　01</i>　／　第二章　数据的表示和运算</div>
      <h1>整数的机器级表示</h1>
      <small>Signed Integers　・　符号付き整数</small>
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
          ± 01
        </text>
      </svg>
    </div>
    <div class="tabs">
      <button
        v-for="(m, i) in modes"
        :key="m"
        :aria-pressed="mode === i"
        @click="
          mode = i;
          refresh();
        "
      >
        <i>0{{ i + 1 }}</i
        >{{ m }}
      </button>
    </div>
    <div class="bar">
      <label class="flex"
        >{{ mode === 2 ? '位串' : '真值'
        }}<input
          v-model="input"
          :class="{ binary: mode === 2 }"
          :maxlength="mode === 2 ? 40 : 13"
          :aria-invalid="!!error"
          spellcheck="false"
          @input="edit"
          @keydown.esc="refresh"
      /></label>
      <div class="choices">
        <small>字长</small
        ><button
          v-for="n in [4, 8, 16, 32]"
          :key="n"
          :aria-pressed="n === width"
          @click="changeWidth(n)"
        >
          {{ n }} 位
        </button>
      </div>
    </div>
    <div v-if="error" id="err" role="alert">{{ error }}</div>
    <div class="presets">
      <button v-for="[n, label] in presets" :key="label" @click="set(n)">
        {{ label }}
      </button>
    </div>
    <template v-if="!error">
      <div v-if="mode === 1" class="choices methods">
        <button
          v-for="(s, i) in ['取反加一', '从右找 1', '补码转移码']"
          :key="s"
          :aria-pressed="method === i"
          @click="
            method = i;
            move(0);
          "
        >
          {{ s }}
        </button>
      </div>
      <CodeAxis v-if="mode === 3" :width="width" :value="x" @select="set" />
      <template v-else>
        <div class="row" v-for="{ n, k } in rows" :key="k">
          <strong
            >{{ names[k] }}<small>{{ english[k] }}</small></strong
          >
          <div v-if="n === null">超出表示范围</div>
          <div v-else class="bits">
            <component
              :is="mode === 1 ? 'span' : 'button'"
              v-for="(v, j) in bin(n)"
              :key="j"
              class="bit"
              :class="{
                one: v === '1',
                sign: j === 0,
                lit: mode === 1 && current[3]?.includes(j),
                pivot: mode === 1 && current[4] === j,
              }"
              :aria-label="names[k] + ' 第 ' + (width - j - 1) + ' 位，' + v"
              @click="flip(k, j)"
              >{{ v }}</component
            >
          </div>
          <div class="hex">
            {{
              n === null
                ? '—'
                : '0x' +
                  n
                    .toString(16)
                    .toUpperCase()
                    .padStart(width / 4, '0')
            }}
          </div>
        </div>
        <div v-if="mode === 0" class="note">
          <b>●　最高位</b
          >　点击任意一位，按所在行的编码重新计算真值。移码采用偏置值
          {{ half }}。<br />
          <template v-if="x === 0"
            >原码和反码各有正零与负零，补码统一为全 0，移码统一为最高位
            1、其余位 0。</template
          >
          <template v-else-if="x === -half"
            >原码和反码无法表示 {{ fmt(x) }}。</template
          >
          <template v-else
            >原码与反码范围　−{{ half - 1 }} ～ {{ half - 1 }}　　
            补码与移码范围　−{{ half }} ～ {{ half - 1 }}</template
          >
        </div>
        <template v-else-if="mode === 1"
          ><div class="note" aria-live="polite">
            <b>第 {{ step + 1 }} 步　</b>{{ current[2] }}
          </div>
          <div class="controls">
            <i>{{ step + 1 }} / {{ steps.length }}</i
            ><button :disabled="step === 0" @click="move(step - 1)">
              ← 上一步</button
            ><button class="primary" :disabled="!last" @click="play">
              {{
                timer ? '暂停' : step === last ? '重新播放' : '自动播放'
              }}</button
            ><button :disabled="step === last" @click="move(step + 1)">
              下一步 →
            </button>
          </div></template
        >
        <template v-else
          ><div class="results">
            <div v-for="(v, i) in readings" :key="i">
              {{ i ? names[i - 1] : '无符号整数' }}<b>{{ fmt(v) }}</b>
            </div>
          </div>
          <div class="note">
            {{
              raw < half
                ? '最高位为 0，前四种读法相同。'
                : '无符号读法中最高位的权为 +' +
                  half +
                  '。原码用它表示负号，反码用各位取反求绝对值，补码中它的权为 −' +
                  half +
                  '。'
            }}
            移码读作 {{ raw }} − {{ half }} = {{ fmt(raw - half) }}。
          </div></template
        >
      </template>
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
input {
  font:
    32px Georgia,
    serif;
  border-bottom: 1px solid var(--line);
  width: 7ch;
  text-align: center;
  cursor: text;
  padding-bottom: 3px;
}
.binary {
  font:
    20px Consolas,
    monospace;
  width: min(35ch, 60vw);
}
.presets {
  display: flex;
  gap: 17px;
  flex-wrap: wrap;
  font-size: 14px;
  color: var(--line);
  margin-bottom: 24px;
}
.presets button {
  text-decoration: underline;
  text-underline-offset: 5px;
  text-decoration-color: var(--rule);
}
.row {
  border-top: 1px solid var(--rule);
  padding: 18px 0;
  gap: 3%;
}
.row strong {
  font-size: 21px;
  font-weight: 400;
  width: 17%;
}
.row small {
  display: block;
  font: italic 14px Georgia;
  margin-top: 3px;
}
.bits {
  display: grid;
  grid-template-columns: repeat(var(--cols), 1fr);
  gap: 6px;
  flex: 1;
  min-width: 0;
}
.bit {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 49px;
  font: 26px Georgia;
  border: 1px solid var(--rule);
  border-radius: 4px;
  background: var(--soft);
}
.one {
  background: color-mix(in srgb, var(--p) 32%, transparent);
}
.sign {
  background: var(--hot);
  color: var(--bg);
}
button.bit:hover {
  transform: translateY(-2px);
  box-shadow: 0 3px var(--planet);
  color: inherit;
}
.sign:hover {
  color: var(--bg) !important;
}
.lit {
  outline: 2px solid var(--hot);
  animation: flip 0.36s;
}
.pivot {
  border-bottom: 4px solid var(--hot);
}
@keyframes flip {
  from {
    transform: rotateX(80deg);
  }
}
.hex {
  width: 13%;
  text-align: right;
  font:
    17px Consolas,
    monospace;
  color: var(--line);
}
.note {
  padding-top: 17px;
  border-top: 1px solid var(--rule);
  line-height: 1.9;
}
.note b,
#err {
  color: var(--hot);
}
footer {
  border-top: 1px solid var(--rule);
  padding: 17px 0;
  margin: 46px 0 10px;
}
.controls {
  margin: 22px 0;
  flex-wrap: wrap;
  gap: 8px;
}
.controls i {
  margin-right: auto;
}
button:disabled {
  opacity: 0.4;
  cursor: default;
}
.results {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  margin: 22px 0;
  gap: 10px;
}
.results div {
  border-top: 1px solid var(--rule);
  padding-top: 12px;
}
.results b {
  display: block;
  font: clamp(18px, 2.6vw, 34px) Georgia;
  margin-top: 8px;
  overflow-wrap: anywhere;
}
.dense .bit {
  font-size: 20px;
  min-height: 38px;
}
#err:not(:empty) {
  margin: 0 0 16px;
}
[hidden] {
  display: none !important;
}
@media (max-width: 800px) {
  .hero svg {
    display: none;
  }
  .hero {
    padding: 15px 0 24px;
  }
  .tabs {
    gap: 0;
    justify-content: space-between;
  }
  .tabs button {
    font-size: 16px;
  }
  .tabs i {
    margin-right: 3px;
    font-size: 12px;
  }
  .row {
    position: relative;
    display: block;
    padding: 14px 0;
  }
  .row strong {
    font-size: 17px;
  }
  .row small {
    display: inline;
    margin-left: 10px;
    font-size: 12px;
  }
  .bits {
    margin-top: 10px;
    gap: 5px;
  }
  .hex {
    position: absolute;
    right: 0;
    top: 17px;
    width: auto;
    font-size: 14px;
  }
  .bit {
    font-size: 21px;
    min-height: 40px;
  }
  .results {
    grid-template-columns: 1fr 1fr;
  }
  .results b {
    font-size: 23px;
  }
  .bar {
    padding: 18px 0;
  }
  .choices button,
  .controls button {
    padding: 5px 10px;
  }
  .presets {
    gap: 11px;
  }
  input {
    font-size: 25px;
  }
  footer {
    font-size: 12px;
    margin-top: 26px;
  }
  .controls i {
    width: 100%;
  }
  .binary {
    font-size: 16px;
  }
  .flex {
    gap: 10px;
  }
}
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}

.lab b {
  margin: 0;
  font-size: inherit;
}
.hero h1 {
  border: 0;
  white-space: normal;
}
.methods {
  margin-bottom: 20px;
}
.hex {
  font-size: clamp(13px, 1.25vw, 17px);
}
input {
  width: 13ch;
  max-width: 68vw;
}
.binary {
  font-size: clamp(12px, 2.2vw, 20px);
  max-width: 72vw;
  width: 34ch;
}
.bits {
  grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
}
.bit {
  font-variant-numeric: tabular-nums;
}
.presets button {
  min-height: 28px;
}
@media (max-width: 800px) {
  .dense .bits {
    grid-template-columns: repeat(8, 1fr);
  }
  .hero h1 {
    font-size: clamp(26px, 7vw, 38px);
  }
  .controls button {
    padding: 5px 7px;
  }
  .tabs button {
    font-size: clamp(13px, 4vw, 16px);
  }
  .hex {
    font-size: 14px;
  }
}
.methods {
  flex-wrap: wrap;
}
@media (max-width: 600px) {
  .tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 16px;
  }
  .tabs button {
    justify-content: center;
  }
  .methods button {
    padding: 5px 7px;
    font-size: 14px;
  }
}
</style>
