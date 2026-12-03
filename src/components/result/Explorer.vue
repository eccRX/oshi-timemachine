<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { Stats } from '../../core/stats'
import { AGENCIES } from '../../core/classify/agency'
import { GENRES } from '../../core/classify/genre'
import { channelMonthly, explorerRows } from '../../core/stats/explorer'
import { dJP, fmt } from '../../core/format'
import { useResult } from '../../composables/useFilter'
import Card from '../ui/Card.vue'
import SectionHead from '../ui/SectionHead.vue'
import SearchInput from '../ui/SearchInput.vue'
import Spark from '../charts/Spark.vue'
import EncounterFacts from './EncounterFacts.vue'

const props = defineProps<{ s: Stats }>()
const { ds, d, g, f, ctx, chName, chHref } = useResult()

const ex = reactive({ q: '', aff: '', cat: '', sort: 'n', dir: -1 as 1 | -1, limit: 50 })
const open = ref(new Set<number>())
const years = computed(() => [...f.years].sort((a, b) => a - b))

const all = computed(() => explorerRows(ctx.value, ex.q, ex.aff, ex.cat, ex.sort, ex.dir))
const rows = computed(() =>
  all.value.slice(0, ex.limit).map((r) => {
    const mv = channelMonthly(ctx.value, r.c)
    return { ...r, spark: props.s.months.map((m) => mv.get(m) ?? 0) }
  }),
)
const cols = computed<{ k: string; l: string; num?: boolean }[]>(() => [
  { k: 'c', l: 'チャンネル' },
  { k: 'aff', l: '事務所' },
  { k: 'cat', l: '主なジャンル' },
  ...years.value.map((y) => ({ k: 'y' + y, l: String(y), num: true })),
  { k: 'n', l: '合計', num: true },
  { k: 'f', l: '初回' },
  { k: 'l', l: '最後' },
  { k: 'trend', l: '推移' },
])

function sortBy(k: string) {
  if (k === 'trend') return
  if (ex.sort === k) ex.dir = ex.dir === 1 ? -1 : 1
  else {
    ex.sort = k
    ex.dir = k === 'c' || k === 'aff' || k === 'cat' ? 1 : -1
  }
}
function toggle(c: number) {
  const s = new Set(open.value)
  if (s.has(c)) s.delete(c)
  else s.add(c)
  open.value = s
}
const setQ = (v: string) => {
  ex.q = v
  ex.limit = 50
}
const ariaSort = (k: string) => (ex.sort === k ? (ex.dir === 1 ? 'ascending' : 'descending') : undefined)
</script>

<template>
  <section aria-labelledby="h-ex">
    <SectionHead id="h-ex" title="チャンネル一覧" sub="選んだ期間に 3 回以上見たチャンネル。行を押すと初回視聴の記録を表示" />
    <Card>
      <div class="ctrl">
        <SearchInput :model-value="ex.q" label="チャンネル名で検索" placeholder="チャンネル名で検索" @update:model-value="setQ" />
        <select v-model="ex.aff" aria-label="事務所で絞り込む" @change="ex.limit = 50">
          <option value="">すべての事務所</option>
          <option v-for="(a, k) in AGENCIES" :key="a" :value="String(k)">{{ a }}</option>
          <option value="-1">個人勢・その他</option>
        </select>
        <select v-model="ex.cat" aria-label="ジャンルで絞り込む" @change="ex.limit = 50">
          <option value="">すべてのジャンル</option>
          <option v-for="(a, k) in GENRES" :key="a" :value="String(k)">{{ a }}</option>
        </select>
        <span class="cnt">{{ fmt(all.length) }} チャンネル</span>
      </div>
      <div class="tw">
        <table>
          <thead>
            <tr>
              <th v-for="c in cols" :key="c.k" :class="{ num: c.num }" :aria-sort="ariaSort(c.k)">
                <button v-if="c.k !== 'trend'" type="button" @click="sortBy(c.k)">
                  {{ c.l }}<span v-if="ex.sort === c.k" aria-hidden="true">{{ ex.dir < 0 ? ' ▼' : ' ▲' }}</span>
                </button>
                <template v-else>{{ c.l }}</template>
              </th>
            </tr>
          </thead>
          <tbody>
            <template v-for="r in rows" :key="r.c">
              <tr class="row" :class="{ open: open.has(r.c) }" @click="toggle(r.c)">
                <td class="nm">
                  <button type="button" class="exp" :aria-expanded="open.has(r.c)" :aria-label="`${chName(r.c)}の初回視聴の記録`" @click.stop="toggle(r.c)">
                    {{ open.has(r.c) ? '▾' : '▸' }}
                  </button>
                  <a v-if="chHref(r.c)" :href="chHref(r.c)" target="_blank" rel="noopener" @click.stop>{{ chName(r.c) }}</a>
                  <span v-else>{{ chName(r.c) }}</span>
                </td>
                <td :class="{ dim: ds.channels[r.c].agency < 0 }">{{ ds.channels[r.c].agency >= 0 ? AGENCIES[ds.channels[r.c].agency] : '—' }}</td>
                <td>{{ GENRES[g.chMainGenre[r.c]] }}</td>
                <td v-for="y in years" :key="y" class="num" :class="{ dim: !r.y[y] }">{{ r.y[y] ? fmt(r.y[y]) : '·' }}</td>
                <td class="num"><b>{{ fmt(r.n) }}</b></td>
                <td class="dim">{{ dJP(d.DI[r.f]) }}</td>
                <td class="dim">{{ dJP(d.DI[r.l]) }}</td>
                <td><Spark :vals="r.spark" :width="120" :height="22" /></td>
              </tr>
              <tr v-if="open.has(r.c)" class="det">
                <td :colspan="cols.length"><EncounterFacts :c="r.c" /></td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
      <button v-if="all.length > ex.limit" type="button" class="more" @click="ex.limit += 100">
        もっと見る（あと {{ fmt(all.length - ex.limit) }} 件）
      </button>
    </Card>
  </section>
</template>

<style scoped>
.ctrl {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
  align-items: center;
  margin-bottom: 12px;
}
select {
  border: 1px solid var(--line);
  background: var(--surface-1);
  color: var(--text-primary);
  border-radius: 6px;
  padding: 6px 8px;
  font: inherit;
  font-size: 13.5px;
}
.cnt {
  font-size: 13px;
  color: var(--text-tertiary);
}
.tw {
  overflow-x: auto;
}
table {
  border-collapse: collapse;
  width: 100%;
  font-size: 13.5px;
}
th,
td {
  padding: 6px 8px;
  border-bottom: 1px solid var(--line);
  text-align: left;
  white-space: nowrap;
}
th {
  font-size: 12.5px;
  color: var(--text-secondary);
}
th button {
  border: 0;
  background: none;
  padding: 0;
  font-weight: 700;
  color: inherit;
}
.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.dim {
  color: var(--text-tertiary);
}
.row {
  cursor: pointer;
}
.row:hover,
.row.open {
  background: var(--surface-2);
}
.nm {
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.exp {
  border: 0;
  background: none;
  width: 18px;
  padding: 0;
  color: var(--text-tertiary);
}
.det td {
  white-space: normal;
  background: var(--surface-2);
  padding: 10px 14px 14px 32px;
}
/* スマホでは表を横にスクロールしても、どのチャンネルの行かわかるようにチャンネル名の列を固定する */
@media (max-width: 560px) {
  thead th:first-child,
  .nm {
    position: sticky;
    left: 0;
    z-index: 1;
    max-width: 150px;
    background: var(--surface-1);
  }
  .row:hover .nm,
  .row.open .nm {
    background: var(--surface-2);
  }
}
.more {
  margin-top: 12px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  border-radius: 6px;
  padding: 6px 14px;
  font-size: 13px;
}
</style>
