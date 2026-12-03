<script setup lang="ts">
import { computed } from 'vue'
import type { Stats } from '../../core/stats'
import { fmt, miJP } from '../../core/format'
import { ticksFor, useResult } from '../../composables/useFilter'
import Card from '../ui/Card.vue'
import SectionHead from '../ui/SectionHead.vue'
import Legend from '../charts/Legend.vue'
import StackArea from '../charts/StackArea.vue'
import VBars from '../charts/VBars.vue'

const props = defineProps<{ s: Stats }>()
const { f, g, colorOf, chName } = useResult()

const ticks = computed(() => ticksFor(props.s.months))
const bars = computed(() =>
  props.s.months.map((m, k) => {
    const n = props.s.monMap.get(m) ?? 0
    return { n, tick: ticks.value[k], tip: `<b>${miJP(m)}</b><br>${fmt(n)} 回` }
  }),
)
const stack = computed(() => {
  const s = props.s
  const chs = f.sel.length ? f.sel : g.value.gtop
  const totals = s.months.map((m) => s.monMap.get(m) ?? 0)
  const ser = chs.map((c) => ({ name: chName(c), color: colorOf(c), vals: s.months.map((m) => s.monCh.get(m)?.get(c) ?? 0) }))
  const other = { name: 'その他', color: '--other', vals: totals.map((t, k) => t - ser.reduce((a, x) => a + x.vals[k], 0)) }
  return { totals, series: [...ser, other] }
})
</script>

<template>
  <section aria-labelledby="h-trend">
    <SectionHead id="h-trend" title="月ごとの推移" />
    <div class="stack">
      <Card title="視聴回数">
        <VBars :items="bars" aria="月ごとの視聴回数" />
      </Card>
      <Card :title="`チャンネル別の割合（${f.sel.length ? '選んだチャンネル' : '全期間の上位 8'}とその他）`">
        <StackArea :labels="s.months.map(miJP)" :ticks="ticks" :series="stack.series" :totals="stack.totals" />
        <Legend :items="stack.series" />
      </Card>
    </div>
  </section>
</template>

<style scoped>
.stack {
  display: grid;
  gap: 16px;
}
</style>
