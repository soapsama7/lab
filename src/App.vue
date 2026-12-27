<script setup lang="ts">
import { ref } from 'vue'
import SubjectMark from './components/SubjectMark.vue'
import { subjects } from './data/subjects'
import { themes, theme, selectTheme } from './themes'
const active = ref(subjects[0])
const opened = ref<string>()
function toggle(item: typeof subjects[number]) {
  active.value = item
  opened.value = opened.value === item.id ? undefined : item.id
}
</script>
<template>
  <header>
    <i>Lab.</i>
    <nav aria-label="主题">
      <span>{{ theme.name }}</span>
      <button
        v-for="item in themes"
        :key="item.id"
        :title="item.name"
        :aria-label="item.name"
        :aria-pressed="theme.id === item.id"
        :style="{ '--c': item.swatch }"
        @click="selectTheme(item)"
      ></button>
    </nav>
  </header>
  <main>
    <figure>
      <svg viewBox="0 0 520 440" aria-hidden="true">
        <g fill="none" stroke="currentColor" opacity=".52">
          <circle cx="260" cy="220" r="176" />
          <ellipse
            cx="260"
            cy="220"
            rx="254"
            ry="76"
            transform="rotate(-21 260 220)"
            stroke-dasharray="3 4"
          />
          <path d="M62 220h16m364 0h16M260 24v14m0 364v14" />
        </g>
        <g class="orb">
          <circle cx="120" cy="113" r="38" fill="var(--p)" />
          <circle cx="424" cy="156" r="8" fill="currentColor" />
          <circle cx="91" cy="311" r="6" fill="var(--planet)" />
          <path
            d="M340 22Q341 40 360 42Q342 44 340 62Q338 44 320 42Q338 40 340 22"
            fill="var(--moon)"
          />
        </g>
        <g id="mark" :key="active.id">
          <circle cx="353" cy="357" r="41" fill="var(--bg)" />
          <g transform="translate(322 326) scale(1.3)">
            <SubjectMark :subject="active" />
          </g>
        </g>
      </svg>
      <div class="mast">
        <h1 lang="ja">実験室</h1>
        <span>しくみを、手のひらに。</span>
      </div>
    </figure>
    <section>
      <div class="cap">学科索引<i>408　/　Vol. 01</i></div>
      <article v-for="(item, i) in subjects" :key="item.id">
        <button
          :aria-expanded="opened === item.id"
          :aria-controls="item.id"
          @mouseenter="active = item"
          @focus="active = item"
          @click="toggle(item)"
        >
          <i>{{ String(i + 1).padStart(2, '0') }}</i>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <SubjectMark :subject="item" />
          </svg>
          <span
            >{{ item.name }}<small>{{ item.en }}</small></span
          ><b aria-hidden="true">＋</b>
        </button>
        <aside :id="item.id" v-show="opened === item.id">
          实验预告　{{ item.experiments.join(' · ') }}
        </aside>
      </article>
    </section>
  </main>
  <footer>
    <i>§ 01　 计算机科学</i
    ><a href="https://soapsama7.github.io/" target="_blank" rel="noopener"
      >回到博客　↗</a
    >
  </footer>
</template>
