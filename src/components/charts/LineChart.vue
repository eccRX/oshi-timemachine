<script setup lang="ts">
import { computed, ref } from 'vue'
import { esc, fmt, fmtK, tipA } from '../../core/format'
import { useWidth } from '../../composables/useWidth'
import { path, yAxis } from './geom'

export interface Series {
  name: string
  color: string
  vals: number[]
}
const props = withDefaults(
  defineProps<{ labels: string[]; ticks: string[]; series: Series[]; pct?: boolean; height?: number; aria?: string }>(),
  { height: 240, aria: '折れ線グラフ' },
)
const box = ref<HTMLElement | null>(null)
const width = useWidth(box)

const g = computed(() => {
  const W = Math.max(300, width.value)
  const H = props.height
  const pl = 44, pr = 12, pt = 12, pb = 26
  const n = props.labels.length
  const iw = W - pl - pr, ih = H - pt - pb
  const { hi, ticks } = yAxis(Math.max(1e-9, ...props.series.flatMap((s) => s.vals)), pt, ih)
  const x = (i: number) => (n > 1 ? pl + (iw * i) / (n - 1) : pl + iw / 2)
  const y = (v: number) => pt + ih - (ih * v) / hi
  const fy = props.pct ? (v: number) => Math.round(v) + '%' : fmtK
  const lines = props.series.map((s) => ({ color: s.color, d: path(s.vals.map((v, i) => [x(i), y(v)])) }))
  const bw = n > 1 ? iw / (n - 1) : iw
  const hits = props.labels.map((lab, i) => {
    const rows = props.series
      .map((s) => ({ s, v: s.vals[i] ?? 0 }))
      .sort((a, b) => b.v - a.v)
      .map((r) => `<span class="sw" style="background:var(${r.s.color})"></span>${esc(r.s.name)}：${props.pct ? r.v.toFixed(1) + '%' : fmt(r.v)}`)
      .join('<br>')
    return { x: x(i), tip: `<b>${esc(lab)}</b><br>${rows}` }
  })
  const tickPos = props.ticks.map((t, i) => ({ t, x: x(i) })).filter((t) => t.t)
  return { W, H, pl, pr, pt, ih, bw, ticks: ticks.map((t) => ({ ...t, label: fy(t.v) })), lines, hits, tickPos }
})
</script>

<template>
  <div ref="box" class="chart">
    <svg :viewBox="`0 0 ${g.W} ${g.H}`" width="100%" :height="g.H" role="img" :aria-label="aria">
      <g v-for="t in g.ticks" :key="t.v">
        <line class="gl" :x1="g.pl" :x2="g.W - g.pr" :y1="t.y" :y2="t.y" />
        <text :x="g.pl - 6" :y="t.y + 4" text-anchor="end">{{ t.label }}</text>
      </g>
      <text v-for="t in g.tickPos" :key="t.x" :x="t.x" :y="g.H - 8" text-anchor="middle">{{ t.t }}</text>
      <line class="xh" x1="0" x2="0" :y1="g.pt" :y2="g.pt + g.ih" />
      <path
        v-for="(l, i) in g.lines"
        :key="i"
        :d="l.d"
        fill="none"
        :stroke="`var(${l.color})`"
        stroke-width="2"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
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
