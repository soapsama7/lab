<script setup lang="ts">
import type { Subject } from '../data/subjects'
defineProps<{ subject: Subject }>()
</script>
<template>
  <g
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linejoin="round"
    fill="none"
  >
    <path :d="subject.path" />
    <circle
      v-for="([x, y], i) in subject.nodes"
      :key="i"
      :cx="x"
      :cy="y"
      r="4"
      :fill="i ? 'var(--bg)' : 'var(--planet)'"
    />
  </g>
</template>
