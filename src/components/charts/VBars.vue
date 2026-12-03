<script setup lang="ts">
import { computed, ref } from 'vue'
import { fmtK, tipA } from '../../core/format'
import { useWidth } from '../../composables/useWidth'
import { roundTop, yAxis } from './geom'

const props = withDefaults(
  defineProps<{ items: { n: number; tick?: string; tip: string }[]; height?: number; aria: string; color?: string }>(),
  { height: 220, color: '--bar' },
)
const box = ref<HTMLElement | null>(null)
const width = useWidth(box)

const g = computed(() => {
  const W = Math.max(300, width.value)
  const H = props.height
  const pl = 40, pr = 8, pt = 10, pb = 26
  const iw = W - pl - pr, ih = H - pt - pb
  const { hi, ticks } = yAxis(Math.max(1, ...props.items.map((i) => i.n)), pt, ih)
  const n = Math.max(1, props.items.length)
  const bw = iw / n
  const gap = Math.min(6, Math.max(1, bw * 0.22))
  // 棒が密なときは、目盛りの文字を間引いて表示する
  const every = Math.max(1, Math.ceil(36 / bw))
  const bars = props.items.map((it, i) => {
    const h = (ih * it.n) / hi
    const x = pl + i * bw + gap / 2
    return { d: roundTop(x, pt + ih - h, Math.max(1, bw - gap), h, 4), hx: pl + i * bw, tx: pl + i * bw + bw / 2, tick: i % every === 0 ? it.tick : '', tip: it.tip }
  })
  return { W, H, pl, pr, pt, ih, bw, ticks, bars }
})
</script>

<template>
  <div ref="box" class="chart">
    <svg :viewBox="`0 0 ${g.W} ${g.H}`" width="100%" :height="g.H" role="img" :aria-label="aria">
      <g v-for="t in g.ticks" :key="t.v">
        <line class="gl" :x1="g.pl" :x2="g.W - g.pr" :y1="t.y" :y2="t.y" />
        <text :x="g.pl - 6" :y="t.y + 4" text-anchor="end">{{ fmtK(t.v) }}</text>
      </g>
      <g v-for="(b, i) in g.bars" :key="i">
        <path :d="b.d" :fill="`var(${color})`" />
        <rect :x="b.hx" :y="g.pt" :width="g.bw" :height="g.ih" fill="transparent" v-bind="tipA(b.tip)" />
        <text v-if="b.tick" :x="b.tx" :y="g.H - 8" text-anchor="middle">{{ b.tick }}</text>
      </g>
    </svg>
  </div>
</template>
