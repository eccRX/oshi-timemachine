<script setup lang="ts">
import { computed, ref } from 'vue'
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
// 初期状態は上位チャンネルどうしの比較。「その他」を入れると面積の大半を占め、上位の推移が読めなくなる
const withOther = ref(false)
const stack = computed(() => {
  const s = props.s
  const chs = f.sel.length ? f.sel : g.value.gtop
  const ser = chs.map((c) => ({ name: chName(c), color: colorOf(c), vals: s.months.map((m) => s.monCh.get(m)?.get(c) ?? 0) }))
  const inTop = s.months.map((_, k) => ser.reduce((a, x) => a + x.vals[k], 0))
  if (!withOther.value) return { totals: inTop, series: ser }
  const totals = s.months.map((m) => s.monMap.get(m) ?? 0)
  const other = { name: 'その他', color: '--other', vals: totals.map((t, k) => t - inTop[k]) }
  return { totals, series: [...ser, other] }
})
const who = computed(() => (f.sel.length ? '選んだチャンネル' : '全期間の上位 8 チャンネル'))
</script>

<template>
  <section aria-labelledby="h-trend">
    <SectionHead id="h-trend" title="月ごとの推移" />
    <div class="stack">
      <Card title="視聴回数">
        <VBars :items="bars" aria="月ごとの視聴回数" />
      </Card>
      <Card :title="withOther ? `チャンネル別の割合（${who}とその他）` : `チャンネル別の割合（${who}の中で）`">
        <StackArea :labels="s.months.map(miJP)" :ticks="ticks" :series="stack.series" :totals="stack.totals" />
        <Legend :items="stack.series" />
        <label class="opt">
          <input v-model="withOther" type="checkbox" />
          その他のチャンネルも含める
        </label>
      </Card>
    </div>
  </section>
</template>

<style scoped>
.stack {
  display: grid;
  gap: 16px;
}
.opt {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  font-size: 13px;
  color: var(--text-secondary);
  cursor: pointer;
}
.opt input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--text-primary);
}
</style>
