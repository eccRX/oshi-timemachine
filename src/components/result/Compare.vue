<script setup lang="ts">
import { computed } from 'vue'
import type { Stats } from '../../core/stats'
import { compareChannels, type ComparePanel } from '../../core/stats/compare'
import { WD, dJP, esc, fmt, hourJP, miJP, pct, tJP, tipA } from '../../core/format'
import { ticksFor, useResult } from '../../composables/useFilter'
import Card from '../ui/Card.vue'
import SectionHead from '../ui/SectionHead.vue'
import Legend from '../charts/Legend.vue'
import LineChart from '../charts/LineChart.vue'
import EncounterFacts from './EncounterFacts.vue'

const props = defineProps<{ s: Stats }>()
const { ds, d, f, ctx, yearsLabel, chName, chHref, vTitle, vHref } = useResult()

const cmp = computed(() => compareChannels(ctx.value, f.sel))
const col = (c: number) => f.slot.get(c) ?? '--other'
const ticks = computed(() => ticksFor(props.s.months))
const monSeries = computed(() =>
  cmp.value.panels.map((p) => ({ name: chName(p.c), color: col(p.c), vals: props.s.months.map((m) => p.mon.get(m) ?? 0) })),
)
const hourSeries = computed(() => cmp.value.panels.map((p) => ({ name: chName(p.c), color: col(p.c), vals: p.hours.map((v) => pct(v, p.n)) })))
const wdSeries = computed(() => cmp.value.panels.map((p) => ({ name: chName(p.c), color: col(p.c), vals: p.wd.map((v) => pct(v, p.n)) })))

const pkH = (p: ComparePanel) => p.hours.indexOf(Math.max(...p.hours))
const pkW = (p: ComparePanel) => p.wd.indexOf(Math.max(...p.wd))
type Cell = { text: string; link?: { text: string; href?: string } }
const table = computed(() => {
  const P = cmp.value.panels
  const totalW = cmp.value.totalW
  const rows: [string, ((p: ComparePanel) => number) | null, (p: ComparePanel) => Cell][] = [
    ['視聴回数', (p) => p.n, (p) => ({ text: fmt(p.n) })],
    ['期間全体に占める割合', (p) => p.n / Math.max(1, totalW), (p) => ({ text: pct(p.n, totalW).toFixed(1) + '%' })],
    ['見た動画の数', (p) => p.videos, (p) => ({ text: fmt(p.videos) })],
    ['1本あたりの視聴回数', (p) => (p.videos ? p.n / p.videos : 0), (p) => ({ text: (p.videos ? p.n / p.videos : 0).toFixed(2) + ' 回' })],
    ['見た日数', (p) => p.days, (p) => ({ text: fmt(p.days) + ' 日' })],
    ['深夜（1〜5時）の割合', (p) => (p.n ? p.night / p.n : 0), (p) => ({ text: pct(p.night, p.n).toFixed(1) + '%' })],
    ['最長の空白期間', (p) => p.gap, (p) => ({ text: fmt(p.gap) + ' 日' })],
    ['ピーク月', null, (p) => ({ text: p.pkM >= 0 ? `${miJP(p.pkM)}（${fmt(p.pkN)}）` : '—' })],
    ['よく見る時間帯', null, (p) => ({ text: p.n ? hourJP(pkH(p)) : '—' })],
    ['よく見る曜日', null, (p) => ({ text: p.n ? WD[pkW(p)] + '曜' : '—' })],
    ['最も多く見た動画', null, (p) => (p.tv >= 0 ? { text: `（${fmt(p.tn)}）`, link: { text: vTitle(p.tv), href: vHref(p.tv) } } : { text: '—' })],
  ]
  return rows.map(([lab, val, show]) => {
    const mx = val && P.length > 1 ? Math.max(...P.map(val)) : null
    return { lab, cells: P.map((p) => ({ ...show(p), win: mx !== null && mx > 0 && val!(p) === mx })) }
  })
})
const topVideos = computed(() =>
  cmp.value.panels.map((p) => {
    const top = [...p.vc]
      .filter(([v]) => ds.videos[v].title)
      .sort((a, b) => b[1] - a[1] || p.vf.get(a[0])! - p.vf.get(b[0])!)
      .slice(0, 10)
    const mx = top.length ? top[0][1] : 1
    return {
      c: p.c,
      items: top.map(([v, n]) => {
        const fi = p.vf.get(v)!, li = p.vl.get(v)!
        return {
          v,
          n,
          w: pct(n, mx),
          range: `${dJP(d.DI[fi])} 〜 ${dJP(d.DI[li])}`,
          tip: `<b>${esc(vTitle(v))}</b><br>${fmt(n)} 回（このチャンネルの ${pct(n, p.n).toFixed(1)}%）<br>初回 ${tJP(ds.tm[fi])}<br>最後 ${tJP(ds.tm[li])}`,
        }
      }),
    }
  }),
)
</script>

<template>
  <section aria-labelledby="h-cmp">
    <SectionHead id="h-cmp" title="チャンネル比較" :sub="`${yearsLabel}、選んだ ${f.sel.length} チャンネル`" />
    <div class="stack">
      <Card title="月ごとの視聴回数">
        <LineChart :labels="s.months.map(miJP)" :ticks="ticks" :series="monSeries" aria="チャンネル比較" />
        <Legend :items="monSeries" />
      </Card>
      <div class="g2">
        <Card title="時間帯ごとの割合（各チャンネル内の %）">
          <LineChart
            :labels="Array.from({ length: 24 }, (_, h) => h + '時台')"
            :ticks="Array.from({ length: 24 }, (_, h) => (h % 3 === 0 ? String(h) : ''))"
            :series="hourSeries"
            pct
            :height="200"
            aria="時間帯ごとの割合"
          />
        </Card>
        <Card title="曜日ごとの割合（%）">
          <LineChart :labels="WD.map((w) => w + '曜')" :ticks="WD" :series="wdSeries" pct :height="200" aria="曜日ごとの割合" />
        </Card>
      </div>
      <Card title="数字でくらべる（太字が最大）">
        <div class="tw">
          <table class="cmp">
            <thead>
              <tr>
                <th />
                <th v-for="p in cmp.panels" :key="p.c" class="num">
                  <i class="sw" :style="{ background: `var(${col(p.c)})` }" /> {{ chName(p.c).slice(0, 18) }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in table" :key="r.lab">
                <td class="lab">{{ r.lab }}</td>
                <td v-for="(c, k) in r.cells" :key="k" class="num" :class="{ win: c.win, tv: !!c.link }">
                  <a v-if="c.link?.href" :href="c.link.href" target="_blank" rel="noopener">{{ c.link.text }}</a>{{ c.text }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <h3 class="sub">よく見た動画 Top 10（{{ yearsLabel }}）</h3>
      <div class="cards">
        <div v-for="t in topVideos" :key="t.c" class="cc" :style="{ borderTopColor: `var(${col(t.c)})` }">
          <a v-if="chHref(t.c)" class="nm" :href="chHref(t.c)" target="_blank" rel="noopener">{{ chName(t.c) }}</a>
          <span v-else class="nm">{{ chName(t.c) }}</span>
          <p v-if="!t.items.length" class="empty">この期間の記録なし</p>
          <ol v-else class="tv10">
            <li v-for="(x, k) in t.items" :key="x.v" v-bind="tipA(x.tip)">
              <span class="k">{{ k + 1 }}</span>
              <a class="t" :href="vHref(x.v)" target="_blank" rel="noopener">{{ vTitle(x.v) }}</a>
              <span class="n">{{ fmt(x.n) }} 回</span>
              <span class="b"><i :style="{ width: x.w + '%', background: `var(${col(t.c)})` }" /></span>
              <span class="d">{{ x.range }}</span>
            </li>
          </ol>
        </div>
      </div>
      <h3 class="sub">初回視聴の記録（全期間）</h3>
      <div class="cards">
        <div v-for="c in f.sel" :key="c" class="cc" :style="{ borderTopColor: `var(${col(c)})` }">
          <span class="nm">{{ chName(c) }}</span>
          <EncounterFacts :c="c" />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.stack {
  display: grid;
  gap: 16px;
}
.g2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.tw {
  overflow-x: auto;
}
.cmp {
  border-collapse: collapse;
  width: 100%;
  font-size: 13.5px;
}
.cmp th,
.cmp td {
  padding: 6px 10px;
  border-bottom: 1px solid var(--line);
  text-align: left;
  vertical-align: top;
}
.cmp th {
  font-size: 12.5px;
  color: var(--text-secondary);
  white-space: nowrap;
}
.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.lab {
  color: var(--text-secondary);
  white-space: nowrap;
}
.win {
  font-weight: 900;
}
.tv {
  text-align: left;
  min-width: 160px;
  font-size: 12.5px;
}
.tv a {
  text-decoration: underline;
  text-underline-offset: 2px;
}
.sub {
  margin: 8px 0 0;
  font-size: 15px;
  font-weight: 700;
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 12px;
}
.cc {
  background: var(--surface-1);
  border: 1px solid var(--line);
  border-top: 4px solid var(--other);
  border-radius: 6px;
  padding: 12px 14px;
  min-width: 0;
}
.nm {
  display: block;
  font-weight: 700;
  margin-bottom: 8px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tv10 {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.tv10 li {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr) auto;
  gap: 0 8px;
  font-size: 13px;
}
.k {
  color: var(--text-tertiary);
  text-align: right;
  grid-row: span 3;
}
.t {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.n {
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
.b {
  grid-column: 2 / -1;
  height: 5px;
  background: var(--surface-2);
  border-radius: 3px;
  overflow: hidden;
}
.b i {
  display: block;
  height: 100%;
}
.d {
  grid-column: 2 / -1;
  font-size: 11.5px;
  color: var(--text-tertiary);
}
@media (max-width: 800px) {
  .g2 {
    grid-template-columns: 1fr;
  }
}
</style>
