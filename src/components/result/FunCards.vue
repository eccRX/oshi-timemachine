<script setup lang="ts">
import { computed } from 'vue'
import type { Stats } from '../../core/stats'
import { dJP, fmt, hourJP, pct, tJP } from '../../core/format'
import { LANGS } from '../../core/classify/lang'
import { useResult } from '../../composables/useFilter'
import SectionHead from '../ui/SectionHead.vue'

const props = defineProps<{ s: Stats }>()
const { ds, d, f, scope, isAll, yearsLabel, chName, vTitle, vHref } = useResult()

interface Fact {
  lab: string
  big: string
  note: string
  link?: { text: string; href?: string }
  small?: boolean
}
const facts = computed<Fact[]>(() => {
  const s = props.s
  const filtered = f.filterOnly && f.sel.length > 0
  const rw = s.rewatch[0]
  const sb = s.session
  const nl = s.newLoves[0]
  const langTot = s.langs.reduce((a, b) => a + b, 0)
  const out: Fact[] = [
    {
      lab: '最長連続視聴',
      big: `${fmt(s.streak.n)} 日`,
      note: `${dJP(s.streak.from)} 〜 ${dJP(s.streak.to)}${s.streak.n >= s.spanDays ? '。期間中は毎日見ていた' : ''}`,
    },
    {
      lab: '最も多く見た日',
      big: `${dJP(s.busiest.d)}`,
      note: `${fmt(s.busiest.n)} 回` + (s.busiest.top.length ? `。主に ${s.busiest.top.map((x) => chName(x[0])).join('、')}` : ''),
    },
    rw !== undefined
      ? { lab: '最も多く見返した動画', big: `${fmt(s.vc[rw])} 回`, note: '', link: { text: vTitle(rw), href: vHref(rw) } }
      : { lab: '最も多く見返した動画', big: '—', note: '2回以上見た動画はなし' },
    s.dayRep
      ? { lab: '1日で同じ動画を見た回数', big: `${fmt(s.dayRep.n)} 回`, note: `${dJP(s.dayRep.d)}：`, link: { text: vTitle(s.dayRep.v), href: vHref(s.dayRep.v) } }
      : { lab: '1日で同じ動画を見た回数', big: '—', note: '1日に2回以上見た動画はなし' },
    {
      lab: '視聴が多い時間帯',
      big: s.peaks.map(hourJP).join('、'),
      note: s.commute ? '朝と夕方の2か所に山がある' : '1日の中で視聴が最も多い時間帯',
    },
    {
      lab: '深夜の視聴（1〜5時）',
      big: `${fmt(s.night)} 回`,
      note:
        s.latest >= 0
          ? `全体の ${pct(s.night, s.total).toFixed(1)}%。最も遅かったのは ${tJP(ds.tm[s.latest])}（${chName(ds.c[s.latest])}）`
          : 'この期間はなし',
    },
    sb
      ? {
          lab: '最長の連続視聴',
          big: `${Math.floor(sb.dur / 60)}時間${sb.dur % 60}分`,
          note: `${tJP(ds.tm[sb.a])} から ${fmt(sb.n)} 本（間隔30分以内）。主に ${sb.top ? chName(sb.top[0]) : '—'}`,
        }
      : { lab: '最長の連続視聴', big: '—', note: '' },
    nl !== undefined && !filtered && !isAll.value
      ? { lab: '新しく見始めたチャンネル', big: chName(nl), note: `${yearsLabel.value}に初めて見て、${fmt(s.cc[nl])} 回`, small: true }
      : { lab: '最初の記録', big: dJP(d.DI[s.first]), note: '最初の1本：', link: { text: vTitle(ds.v[s.first]), href: vHref(ds.v[s.first]) } },
    {
      lab: 'ライブカメラ',
      big: `${fmt(s.livecam)} 回`,
      note: s.lcTop.length ? 'よく見た場所：' + s.lcTop.map((x) => x[0]).join('、') : 'この期間はなし',
    },
    {
      lab: `${LANGS[0]}タイトルの割合`,
      big: `${pct(s.langs[0], langTot).toFixed(0)}%`,
      note: `タイトルが残っている動画のうち。ほかは ${LANGS.slice(1, 4)
        .map((l, i) => `${l} ${pct(s.langs[i + 1], langTot).toFixed(0)}%`)
        .join('、')}`,
    },
    { lab: '削除・非公開になった動画', big: `${fmt(s.removed)} 回分`, note: 'タイトルが残っておらず、URL だけが記録されている' },
    {
      lab: 'YouTube Music',
      big: `${fmt(s.music)} 回`,
      note: scope.shorts ? `ショート（#shorts 付き）は ${fmt(s.shorts)} 回` : 'ショートは集計に含めていません',
    },
  ]
  return out
})
</script>

<template>
  <section aria-labelledby="h-facts">
    <SectionHead id="h-facts" title="数字で見る傾向" :sub="yearsLabel" />
    <div class="facts">
      <div v-for="x in facts" :key="x.lab" class="fc">
        <div class="lab">{{ x.lab }}</div>
        <div class="big" :class="{ sm: x.small }">{{ x.big }}</div>
        <div class="note">
          {{ x.note }}<a v-if="x.link && x.link.href" :href="x.link.href" target="_blank" rel="noopener">{{ x.link.text }}</a
          ><template v-else-if="x.link">{{ x.link.text }}</template>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.facts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0;
  border-top: 1px solid var(--line);
  border-left: 1px solid var(--line);
}
.fc {
  padding: 14px 16px;
  border-right: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  background: var(--surface-1);
}
.lab {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--text-secondary);
}
.big {
  font-size: 22px;
  font-weight: 900;
  line-height: 1.25;
  overflow-wrap: anywhere;
}
.big.sm {
  font-size: 18px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.note {
  font-size: 13px;
  color: var(--text-secondary);
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}
.note a {
  color: var(--text-primary);
  text-decoration: underline;
  text-underline-offset: 2px;
}
@media (max-width: 1000px) {
  .facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
/* スマホも 2 列。1 列だと 12 枚で 1,500px ほどになり、グラフまで遠い */
@media (max-width: 560px) {
  .fc {
    padding: 10px 12px;
    gap: 2px;
  }
  .lab {
    font-size: 11.5px;
  }
  .big {
    font-size: 18px;
  }
  .big.sm {
    font-size: 15px;
  }
  .note {
    font-size: 12px;
  }
}
</style>
