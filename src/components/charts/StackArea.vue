<script setup lang="ts">
import { computed, ref } from 'vue'
import { esc, fmt, pct, tipA } from '../../core/format'
import { useWidth } from '../../composables/useWidth'
import { path } from './geom'
import type { Series } from './LineChart.vue'

const props = withDefaults(
  defineProps<{ labels: string[]; ticks: string[]; series: Series[]; totals: number[]; aria?: string }>(),
  { aria: 'チャンネル別の推移' },
)
const box = ref<HTMLElement | null>(null)
const width = useWidth(box)

const g = computed(() => {
  const W = Math.max(300, width.value)
  const H = 260
  const pl = 44, pr = 12, pt = 10, pb = 26
  const n = props.labels.length
  const iw = W - pl - pr, ih = H - pt - pb
  const x = (i: number) => (n > 1 ? pl + (iw * i) / (n - 1) : pl)
  const y = (f: number) => pt + ih - ih * f
  let base = new Array<number>(n).fill(0)
  const areas = props.series.map((s) => {
    const top = base.map((b, i) => b + (props.totals[i] ? (s.vals[i] ?? 0) / props.totals[i] : 0))
    const d =
      path(top.map((v, i) => [x(i), y(v)])) +
      base
        .map((v, i) => [i, v])
        .reverse()
        .map(([i, v]) => `L${x(i).toFixed(1)},${y(v).toFixed(1)}`)
        .join('') +
      'Z'
    base = top
    return { d, color: s.color }
  })
  const bw = n > 1 ? iw / (n - 1) : iw
  const hits = props.labels.map((lab, i) => {
    const rows = props.series
      .map((s) => ({ s, v: s.vals[i] ?? 0 }))
      .filter((r) => r.v > 0)
      .sort((a, b) => b.v - a.v)
      .map((r) => `<span class="sw" style="background:var(${r.s.color})"></span>${esc(r.s.name)}：${pct(r.v, props.totals[i]).toFixed(0)}%（${fmt(r.v)}）`)
      .join('<br>')
    return { x: x(i), tip: `<b>${esc(lab)}</b>（計 ${fmt(props.totals[i] ?? 0)}）<br>${rows}` }
  })
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ f, y: y(f) }))
  const tickPos = props.ticks.map((t, i) => ({ t, x: x(i) })).filter((t) => t.t)
  return { W, H, pl, pr, pt, ih, bw, areas, hits, grid, tickPos }
})
</script>

<template>
  <div ref="box" class="chart">
    <svg :viewBox="`0 0 ${g.W} ${g.H}`" width="100%" :height="g.H" role="img" :aria-label="aria">
      <g v-for="t in g.grid" :key="t.f">
        <line class="gl" :x1="g.pl" :x2="g.W - g.pr" :y1="t.y" :y2="t.y" />
        <text :x="g.pl - 6" :y="t.y + 4" text-anchor="end">{{ t.f * 100 }}%</text>
      </g>
      <path v-for="(a, i) in g.areas" :key="i" :d="a.d" :fill="`var(${a.color})`" stroke="var(--surface-1)" stroke-width="1" />
      <text v-for="t in g.tickPos" :key="t.x" :x="t.x" :y="g.H - 8" text-anchor="middle">{{ t.t }}</text>
      <line class="xh" x1="0" x2="0" :y1="g.pt" :y2="g.pt + g.ih" />
      <rect
        v-for="(h, i) in g.hits"
        :key="i"
        :x="h.x - g.bw / 2"
        :y="g.pt"
        :width="g.bw"
        :height="g.ih"
        fill="transparent"
        :data-x="h.x"
        v-bind="tipA(h.tip)"
      />
    </svg>
  </div>
</template>
