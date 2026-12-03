<script setup lang="ts">
import { computed } from 'vue'
import { esc, fmt, pct, tipA } from '../../core/format'

const props = defineProps<{ items: { k: string; n: number; color: string }[]; aria?: string }>()

const R = 70, r = 46, S = 160, c = S / 2
const g = computed(() => {
  const total = props.items.reduce((a, b) => a + b.n, 0)
  if (!total) return null
  let a = -Math.PI / 2
  const p = (ang: number, rad: number) => [c + rad * Math.cos(ang), c + rad * Math.sin(ang)]
  const arcs = props.items
    .filter((it) => it.n > 0)
    .map((it) => {
      const f = it.n / total
      const a2 = a + f * Math.PI * 2
      const large = a2 - a > Math.PI ? 1 : 0
      let d: string
      if (f >= 0.9999) d = `M${c},${c - R}A${R},${R} 0 1 1 ${c - 0.01},${c - R}L${c - 0.01},${c - r}A${r},${r} 0 1 0 ${c},${c - r}Z`
      else {
        const [x1, y1] = p(a, R), [x2, y2] = p(a2, R), [x3, y3] = p(a2, r), [x4, y4] = p(a, r)
        d = `M${x1},${y1}A${R},${R} 0 ${large} 1 ${x2},${y2}L${x3},${y3}A${r},${r} 0 ${large} 0 ${x4},${y4}Z`
      }
      a = a2
      return { d, color: it.color, tip: tipOf(it, total) }
    })
  const rows = props.items.map((it) => ({ ...it, p: pct(it.n, total).toFixed(1), tip: tipOf(it, total) }))
  return { total, arcs, rows, head: { p: pct(props.items[0].n, total).toFixed(0), k: props.items[0].k } }
})
function tipOf(it: { k: string; n: number }, total: number) {
  return `<b>${esc(it.k)}</b><br>${fmt(it.n)}（${pct(it.n, total).toFixed(1)}%）`
}
</script>

<template>
  <p v-if="!g" class="empty">データなし</p>
  <div v-else class="donut">
    <svg :width="S" :height="S" :viewBox="`0 0 ${S} ${S}`" role="img" :aria-label="aria ?? 'ドーナツグラフ'">
      <path v-for="(a, i) in g.arcs" :key="i" :d="a.d" :fill="`var(${a.color})`" stroke="var(--surface-1)" stroke-width="2" v-bind="tipA(a.tip)" />
      <text :x="c" :y="c - 2" text-anchor="middle" class="big">{{ g.head.p }}%</text>
      <text :x="c" :y="c + 16" text-anchor="middle">{{ g.head.k }}</text>
    </svg>
    <div class="dl">
      <div v-for="row in g.rows" :key="row.k" class="r" v-bind="tipA(row.tip)">
        <i class="sw" :style="{ background: `var(${row.color})` }" />
        <span class="nm">{{ row.k }}</span>
        <span class="n">{{ fmt(row.n) }}</span>
        <span class="p">{{ row.p }}%</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.donut {
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: center;
}
.big {
  font-size: 20px;
  font-weight: 900;
  fill: var(--text-primary);
}
.dl {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 13px;
  width: 100%;
}
.r {
  display: grid;
  grid-template-columns: 14px minmax(0, 1fr) auto auto;
  gap: 6px;
  align-items: center;
}
.nm {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.n {
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.p {
  color: var(--text-tertiary);
  font-variant-numeric: tabular-nums;
  width: 46px;
  text-align: right;
}
</style>
