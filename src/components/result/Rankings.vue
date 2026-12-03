<script setup lang="ts">
import { computed, reactive } from 'vue'
import type { Stats } from '../../core/stats'
import { AGENCIES } from '../../core/classify/agency'
import { dJP, esc, fmt, miJP, pct, tJP } from '../../core/format'
import { useResult } from '../../composables/useFilter'
import Card from '../ui/Card.vue'
import SectionHead from '../ui/SectionHead.vue'
import HBarList, { type HBarRow } from '../charts/HBarList.vue'
import Spark from '../charts/Spark.vue'
import MoreButton from '../ui/MoreButton.vue'

const props = defineProps<{ s: Stats }>()
const { ds, d, g, f, isAll, yearsLabel, colorOf, chName, chHref, vTitle, vHref } = useResult()

const top = computed<HBarRow[]>(() =>
  props.s.topCh.slice(0, 15).map((c) => ({
    label: chName(c),
    href: chHref(c),
    n: props.s.cc[c],
    color: colorOf(c),
    chip: ds.channels[c].agency >= 0 ? AGENCIES[ds.channels[c].agency] : undefined,
    tip: `<b>${esc(chName(c))}</b><br>${fmt(props.s.cc[c])} 回（${pct(props.s.cc[c], props.s.total).toFixed(1)}%）`,
  })),
)
const fresh = computed<HBarRow[]>(() =>
  props.s.newLoves.map((c) => ({
    label: chName(c),
    href: chHref(c),
    n: props.s.cc[c],
    color: colorOf(c),
    tip: `<b>${esc(chName(c))}</b><br>初回 ${tJP(ds.tm[g.value.chRecs[c][0]])}<br>この期間 ${fmt(props.s.cc[c])} 回`,
  })),
)
// スマホでは各一覧を先頭の数件だけ見せる（全部並べると、この節だけで 5,000px 近くになる）。
// 畳むのは CSS（.fold）で 560px 以下のときだけ。PC では fold が付いていても全件見える
const FOLD = 5
const open = reactive(new Set<string>())
const folded = (k: string, len: number, n = FOLD) => !open.has(k) && len > n

const multiYear = computed(() => f.years.size > 1)
const filtered = computed(() => f.filterOnly && f.sel.length > 0)

// 繰り返し見た動画：動画のチャンネルは、データ中で最初に出てきたものを使う
const rewatch = computed(() =>
  props.s.rewatch.map((v) => {
    const i = ds.v.indexOf(v)
    return { v, n: props.s.vc[v], c: i >= 0 ? ds.c[i] : -1 }
  }),
)
const curves = computed(() =>
  props.s.lifeCurves.map(({ c, vals }) => {
    const months = props.s.months
    const pk = vals.indexOf(Math.max(...vals))
    const fi = vals.findIndex((v) => v > 0)
    const la = vals.length - 1 - [...vals].reverse().findIndex((v) => v > 0)
    return { c, vals, from: miJP(months[fi]), to: miJP(months[la]), pk: `${miJP(months[pk])}（${fmt(vals[pk])} 回）`, n: props.s.cc[c] }
  }),
)
</script>

<template>
  <section aria-labelledby="h-rank">
    <SectionHead id="h-rank" title="チャンネルのランキング" :sub="yearsLabel" />
    <div class="g2">
      <Card title="よく見たチャンネル Top 15">
        <HBarList :rows="top" :class="{ fold: folded('top', top.length) }" />
        <MoreButton v-if="folded('top', top.length)" :rest="top.length - FOLD" @click="open.add('top')" />
      </Card>
      <div class="col">
        <Card v-if="multiYear" title="年別 Top 3">
          <div v-for="o in s.yearTop" :key="o.y" class="yt">
            <div class="y dot">{{ o.y }}</div>
            <ol>
              <li v-for="([c, n], k) in o.top" :key="c">
                <span class="rk">{{ k + 1 }}</span><span class="nm">{{ chName(c) }}</span><span class="n">{{ fmt(n) }}</span>
              </li>
            </ol>
          </div>
        </Card>
        <Card v-if="!filtered" :title="`${yearsLabel}に初めて見たチャンネル`">
          <p v-if="isAll || !fresh.length" class="empty">
            {{ isAll ? '全期間では、すべてのチャンネルが「初めて見た」扱いになるため表示しません。年を選ぶと表示されます。' : `記録の最初の年（${d.years[0]}年）は、すべてのチャンネルが初めてになるため表示しません。` }}
          </p>
          <template v-else>
            <HBarList :rows="fresh" :class="{ fold: folded('fresh', fresh.length) }" />
            <MoreButton v-if="folded('fresh', fresh.length)" :rest="fresh.length - FOLD" @click="open.add('fresh')" />
          </template>
        </Card>
      </div>
    </div>

    <div class="g3">
      <Card title="100回に達するまでの日数">
        <p class="ins">初回から100回目までにかかった日数（短い順）</p>
        <p v-if="!s.numa.length" class="empty">100回に達したチャンネルはなし</p>
        <div v-else class="ls" :class="{ fold: folded('numa', s.numa.length) }">
          <div v-for="o in s.numa" :key="o.c" class="r">
            <span class="a">{{ chName(o.c) }}</span><span class="b dot">{{ fmt(o.days) }} 日</span>
            <span class="c">{{ dJP(o.from) }} 〜 {{ dJP(o.to) }}</span>
          </div>
        </div>
        <MoreButton v-if="folded('numa', s.numa.length)" :rest="s.numa.length - FOLD" @click="open.add('numa')" />
      </Card>
      <Card title="最近見ていないチャンネル">
        <p class="ins">50回以上見たが、期間の終わり（{{ dJP(s.endD) }}）の60日以上前から見ていない</p>
        <p v-if="!s.gobu.length" class="empty">該当なし</p>
        <div v-else class="ls" :class="{ fold: folded('gobu', s.gobu.length) }">
          <div v-for="o in s.gobu" :key="o.c" class="r">
            <span class="a">{{ chName(o.c) }}</span><span class="b dot">{{ fmt(o.gap) }} 日</span>
            <span class="c">{{ fmt(o.n) }} 回。最後は {{ dJP(o.last) }}</span>
          </div>
        </div>
        <MoreButton v-if="folded('gobu', s.gobu.length)" :rest="s.gobu.length - FOLD" @click="open.add('gobu')" />
      </Card>
      <Card title="毎月見ているチャンネル">
        <p class="ins">記録のある {{ fmt(s.mTot) }} か月のうち、何か月見たか</p>
        <div class="ls" :class="{ fold: folded('kaikin', s.kaikin.length) }">
          <div v-for="o in s.kaikin" :key="o.c" class="r">
            <span class="a">{{ chName(o.c) }}</span><span class="b dot">{{ o.m }} / {{ s.mTot }}</span>
            <span class="c">{{ fmt(o.n) }} 回</span>
          </div>
        </div>
        <MoreButton v-if="folded('kaikin', s.kaikin.length)" :rest="s.kaikin.length - FOLD" @click="open.add('kaikin')" />
      </Card>
    </div>

    <Card title="上位 12 チャンネルの月別推移">
      <div class="sm" :class="{ fold: folded('curves', curves.length, 4) }">
        <div v-for="x in curves" :key="x.c" class="smc">
          <div class="t">{{ chName(x.c) }}</div>
          <Spark :vals="x.vals" :width="232" :height="40" :color="colorOf(x.c)" />
          <div class="dd"><span>{{ x.from }}</span><span>ピーク {{ x.pk }}</span><span>{{ x.to }}</span></div>
        </div>
      </div>
      <MoreButton v-if="folded('curves', curves.length, 4)" :rest="curves.length - 4" @click="open.add('curves')" />
    </Card>

    <Card title="繰り返し見た動画 Top 10">
      <ol class="rw" :class="{ fold: folded('rw', rewatch.length) }">
        <li v-for="(x, k) in rewatch" :key="x.v">
          <span class="no dot">{{ k + 1 }}</span>
          <span class="tt">
            <a :href="vHref(x.v)" target="_blank" rel="noopener">{{ vTitle(x.v) }}</a>
            <span class="ch">{{ chName(x.c) }}</span>
          </span>
          <span class="x dot">{{ fmt(x.n) }}<small> 回</small></span>
        </li>
      </ol>
      <MoreButton v-if="folded('rw', rewatch.length)" :rest="rewatch.length - FOLD" @click="open.add('rw')" />
    </Card>
  </section>
</template>

<style scoped>
section {
  display: grid;
  gap: 16px;
}
section > :first-child {
  margin-bottom: -4px;
}
.g2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.col {
  display: grid;
  gap: 16px;
  align-content: start;
}
.g3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.yt {
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  gap: 8px;
  margin-bottom: 10px;
}
.y {
  font-size: 18px;
}
.yt ol {
  list-style: none;
  margin: 0;
  padding: 0;
}
.yt li {
  display: grid;
  grid-template-columns: 16px minmax(0, 1fr) auto;
  gap: 8px;
  font-size: 14px;
}
.rk {
  color: var(--text-tertiary);
  font-size: 12px;
  text-align: right;
  padding-top: 2px;
}
.nm {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.n {
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
.ins {
  margin: -4px 0 10px;
  font-size: 12.5px;
  color: var(--text-tertiary);
}
.ls {
  display: grid;
  gap: 10px;
}
.r {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0 10px;
}
.r .a {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 700;
  font-size: 14px;
}
.r .b {
  font-size: 15px;
}
.r .c {
  grid-column: 1 / -1;
  font-size: 12px;
  color: var(--text-tertiary);
}
.sm {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(232px, 1fr));
  gap: 14px 18px;
}
.smc .t {
  font-size: 13.5px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dd {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  font-size: 11px;
  color: var(--text-tertiary);
}
.rw {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}
.rw li {
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
}
.no {
  font-size: 18px;
  color: var(--text-tertiary);
  text-align: right;
}
.tt {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.tt a {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 14px;
}
.ch {
  font-size: 12px;
  color: var(--text-tertiary);
}
.x {
  font-size: 20px;
}
.x small {
  font-size: 12px;
  color: var(--text-tertiary);
}
@media (max-width: 900px) {
  .g2,
  .g3 {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 560px) {
  .fold > :deep(li:nth-child(n + 6)),
  .ls.fold > .r:nth-child(n + 6),
  .sm.fold > .smc:nth-child(n + 5) {
    display: none;
  }
}
</style>
