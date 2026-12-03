<script setup lang="ts">
import { computed } from 'vue'
import type { Stats } from '../../core/stats'
import type { Top } from '../../core/stats/time'
import { BANDS, WD, esc, fmt, hourJP, pct, tipA } from '../../core/format'
import { useResult } from '../../composables/useFilter'
import Card from '../ui/Card.vue'
import SectionHead from '../ui/SectionHead.vue'
import ClockHeat from '../charts/ClockHeat.vue'

const props = defineProps<{ s: Stats }>()
const { colorOf, chName } = useResult()

const insight = computed(() => {
  const s = props.s
  const mx = s.weekday.indexOf(Math.max(...s.weekday))
  const mn = s.weekday.indexOf(Math.min(...s.weekday))
  const quiet = s.hours.indexOf(Math.min(...s.hours))
  return { mx: WD[mx], mn: WD[mn], quiet, peaks: s.peaks.map(hourJP).join('と') }
})
const box = (lab: string, sub: string, o: Top | null) => ({
  lab,
  sub,
  name: o ? chName(o.c) : '—',
  n: o ? `${fmt(o.n)} 回（${pct(o.n, o.tot).toFixed(0)}%）` : '',
  color: o ? colorOf(o.c) : '--other',
  tip: o ? `<b>${esc(lab)}</b><br>${esc(chName(o.c))}：${fmt(o.n)} 回（${pct(o.n, o.tot).toFixed(0)}%）` : '',
})
const bands = computed(() => props.s.bandTop.map((o, k) => box(BANDS[k][0], BANDS[k][1], o)))
const wds = computed(() => props.s.wdTop.map((o, k) => box(WD[k] + '曜', '', o)))
</script>

<template>
  <section aria-labelledby="h-rhythm">
    <SectionHead id="h-rhythm" title="曜日と時間帯" />
    <Card>
      <p class="insight">
        最も多いのは <b>{{ insight.mx }}曜</b>、最も少ないのは <b>{{ insight.mn }}曜</b>。視聴が最も少ない時間帯は
        <b>{{ insight.quiet }}時台</b>、多いのは <b>{{ insight.peaks }}</b>。
      </p>
      <ClockHeat :heat="s.heat" />
      <h3>時間帯ごとの最多チャンネル</h3>
      <div class="boxes bands">
        <div v-for="b in bands" :key="b.lab" class="bx" :style="{ borderLeftColor: `var(${b.color})` }" v-bind="b.tip ? tipA(b.tip) : {}">
          <div class="m">{{ b.lab }}<span v-if="b.sub">（{{ b.sub }}）</span></div>
          <div class="c">{{ b.name }}</div>
          <div class="n">{{ b.n }}</div>
        </div>
      </div>
      <h3>曜日ごとの最多チャンネル</h3>
      <div class="boxes wds">
        <div v-for="b in wds" :key="b.lab" class="bx" :style="{ borderLeftColor: `var(${b.color})` }" v-bind="b.tip ? tipA(b.tip) : {}">
          <div class="m">{{ b.lab }}</div>
          <div class="c">{{ b.name }}</div>
          <div class="n">{{ b.n }}</div>
        </div>
      </div>
    </Card>
  </section>
</template>

<style scoped>
.insight {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 0 0 12px;
}
.insight b {
  color: var(--text-primary);
}
h3 {
  margin: 20px 0 8px;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-secondary);
}
.boxes {
  display: grid;
  gap: 8px;
}
.bands {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}
.wds {
  grid-template-columns: repeat(7, minmax(0, 1fr));
}
.bx {
  border-left: 4px solid var(--other);
  background: var(--surface-2);
  border-radius: 0 6px 6px 0;
  padding: 8px 10px;
  min-width: 0;
}
.m {
  font-size: 12px;
  color: var(--text-tertiary);
}
.c {
  font-weight: 700;
  font-size: 13.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.n {
  font-size: 12px;
  color: var(--text-secondary);
}
@media (max-width: 900px) {
  .bands,
  .wds {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
