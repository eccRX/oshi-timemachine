<script setup lang="ts">
// 期間ごとの 1 位：各期間の 1 位のチャンネルを横一列の色帯に並べ、色が変わるところが入れ替わり
import { computed, ref } from 'vue'
import { succession } from '../../core/stats/succession'
import { esc, fmt, miJP, tipA } from '../../core/format'
import { useResult } from '../../composables/useFilter'
import Card from '../ui/Card.vue'
import SectionHead from '../ui/SectionHead.vue'

const { ctx, colorOf, chName, yearsLabel } = useResult()
const unit = ref<'quarter' | 'month'>('quarter')

const label = (p: number) => (unit.value === 'month' ? miJP(p) : `${Math.floor(p / 4)} Q${(p % 4) + 1}`)
const span = (from: number, to: number) => (from === to ? label(from) : `${label(from)} 〜 ${label(to)}`)

const view = computed(() => {
  const reigns = succession(ctx.value, unit.value)
  if (!reigns.length) return null
  const lo = reigns[0].from
  const hi = reigns[reigns.length - 1].to
  const len = hi - lo + 1
  const segs = reigns.map((r, k) => ({
    ...r,
    left: ((r.from - lo) / len) * 100,
    width: ((r.to - r.from + 1) / len) * 100,
    color: colorOf(r.c),
    change: k > 0,
    tip: `<b>${esc(span(r.from, r.to))}</b><br>${esc(chName(r.c))}<br>${fmt(r.n)} 回（その期間の ${(r.share * 100).toFixed(0)}%）`,
  }))
  // 年の目盛り
  const per = unit.value === 'month' ? 12 : 4
  const years: { y: number; left: number }[] = []
  for (let p = lo; p <= hi; p++) if (p % per === 0 || p === lo) years.push({ y: Math.floor(p / per), left: ((p - lo) / len) * 100 })
  return { segs, years }
})
</script>

<template>
  <section aria-labelledby="h-succ">
    <SectionHead id="h-succ" title="期間ごとの 1 位" :sub="`${yearsLabel}。各期間で最も多く見たチャンネルと、その入れ替わり`">
      <div class="seg" role="group" aria-label="期間の単位">
        <button type="button" :aria-pressed="unit === 'quarter'" @click="unit = 'quarter'">四半期</button>
        <button type="button" :aria-pressed="unit === 'month'" @click="unit = 'month'">月</button>
      </div>
    </SectionHead>
    <Card>
      <p v-if="!view" class="empty">この条件では記録がありません。</p>
      <template v-else>
        <div class="band" role="img" aria-label="期間ごとの 1 位の推移">
          <div
            v-for="s in view.segs"
            :key="s.from"
            class="sg"
            :class="{ change: s.change }"
            :style="{ left: s.left + '%', width: s.width + '%', background: `var(${s.color})` }"
            v-bind="tipA(s.tip)"
          />
        </div>
        <div class="axis">
          <span v-for="y in view.years" :key="y.y" class="dot" :style="{ left: y.left + '%' }">{{ y.y }}</span>
        </div>
        <ol class="list">
          <li v-for="s in view.segs" :key="s.from">
            <i class="sw" :style="{ background: `var(${s.color})` }" />
            <span class="p dot">{{ span(s.from, s.to) }}</span>
            <span class="nm">{{ chName(s.c) }}</span>
            <span class="n">{{ fmt(s.n) }} 回・{{ (s.share * 100).toFixed(0) }}%</span>
          </li>
        </ol>
      </template>
    </Card>
  </section>
</template>

<style scoped>
.seg {
  margin-left: auto;
  display: inline-flex;
  border: 1px solid var(--line);
  border-radius: 6px;
  overflow: hidden;
}
.seg button {
  border: 0;
  background: var(--surface-1);
  padding: 3px 12px;
  font-size: 13px;
}
.seg button[aria-pressed='true'] {
  background: var(--text-primary);
  color: var(--surface-1);
}
.band {
  position: relative;
  height: 36px;
  border-radius: 4px;
  background: var(--surface-2);
  overflow: hidden;
}
.sg {
  position: absolute;
  top: 0;
  bottom: 0;
}
/* 入れ替わり：左側に細い切れ目 */
.sg.change {
  border-left: 2px solid var(--surface-1);
}
.axis {
  position: relative;
  height: 20px;
  font-size: 12px;
  color: var(--text-tertiary);
}
.axis span {
  position: absolute;
  top: 2px;
  border-left: 1px solid var(--line);
  padding-left: 4px;
}
.list {
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 6px 24px;
}
.list li {
  display: grid;
  grid-template-columns: 12px auto minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
  font-size: 13.5px;
}
.p {
  font-size: 13px;
  color: var(--text-secondary);
  white-space: nowrap;
}
.nm {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 700;
}
.n {
  font-size: 12px;
  color: var(--text-tertiary);
  white-space: nowrap;
}
</style>
