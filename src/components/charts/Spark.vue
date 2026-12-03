<script setup lang="ts">
import { computed } from 'vue'
import { path } from './geom'

const props = withDefaults(defineProps<{ vals: number[]; width?: number; height?: number; color?: string }>(), {
  width: 220,
  height: 36,
  color: '--bar',
})
const d = computed(() => {
  const n = props.vals.length
  if (n < 2) return null
  const W = props.width, H = props.height
  const max = Math.max(1, ...props.vals)
  const line = path(props.vals.map((v, i) => [(i / (n - 1)) * W, H - 2 - ((H - 4) * v) / max]))
  return { line, area: `${line}L${W},${H}L0,${H}Z` }
})
</script>

<template>
  <svg v-if="d" :width="width" :height="height" :viewBox="`0 0 ${width} ${height}`" aria-hidden="true">
    <path :d="d.area" :fill="`var(${color})`" opacity="0.18" />
    <path :d="d.line" fill="none" :stroke="`var(${color})`" stroke-width="1.6" stroke-linejoin="round" />
  </svg>
</template>
