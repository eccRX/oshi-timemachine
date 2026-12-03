<script setup lang="ts">
// この日の視聴：カレンダーのヒートマップと、その日のタイムライン
import { computed, ref } from 'vue'
import type { Stats } from '../../core/stats'
import { dayView } from '../../core/stats/dayView'
import { WD, dISO, dJP, fmt, hmJP } from '../../core/format'
import { useResult } from '../../composables/useFilter'
import Card from '../ui/Card.vue'
import SectionHead from '../ui/SectionHead.vue'
import CalendarHeat from '../charts/CalendarHeat.vue'

defineProps<{ s: Stats }>()
const { d, f, ctx, chName, chHref, vTitle, vHref } = useResult()

const day = ref(d.maxDI)
const view = computed(() => dayView(ctx.value, day.value))
const years = computed(() => [...f.years].sort((a, b) => a - b))
const wd = (di: number) => WD[(((di + 3) % 7) + 7) % 7]

function pickDate(e: Event) {
  const v = (e.target as HTMLInputElement).value
  if (!v) return
  const t = Date.parse(v + 'T00:00:00Z')
  if (Number.isFinite(t)) day.value = Math.round(t / 86400000)
}
function step(n: number) {
  day.value = Math.min(d.maxDI, Math.max(d.minDI, day.value + n))
}
</script>

<template>
  <section aria-labelledby="h-day">
    <SectionHead id="h-day" title="日別の視聴" sub="色が濃いほど、その日の視聴回数が多い。日付を押すとその日の記録を表示" />
    <Card>
      <CalendarHeat :day-map="s.dayMap" :years="years" :selected="day" @pick="day = $event" />
    </Card>
    <Card class="dayc">
      <div class="ctrl">
        <h3 class="dot">{{ dJP(day) }}（{{ wd(day) }}）</h3>
        <span class="cnt">{{ fmt(view.items.length) }} 件</span>
        <span class="sp" />
        <button type="button" class="b" :disabled="day <= d.minDI" @click="step(-1)">前の日</button>
        <button type="button" class="b" :disabled="day >= d.maxDI" @click="step(1)">次の日</button>
        <button type="button" class="b" :disabled="view.yearAgo === null" @click="view.yearAgo !== null && (day = view.yearAgo)">1年前の今日</button>
        <label class="date">
          <span class="vh">日付を選ぶ</span>
          <input type="date" :value="dISO(day)" :min="dISO(d.minDI)" :max="dISO(d.maxDI)" @change="pickDate" />
        </label>
      </div>
      <p v-if="!view.items.length" class="empty">この日の記録はありません。</p>
      <ol v-else class="tl">
        <li v-for="x in view.items" :key="x.i">
          <span class="t dot">{{ hmJP(x.tm) }}</span>
          <span class="body">
            <span v-if="x.kind === 1" class="badge">Music</span>
            <a v-if="x.kind !== 2 && vHref(x.v)" class="ttl" :href="vHref(x.v)" target="_blank" rel="noopener">{{ vTitle(x.v) }}</a>
            <span v-else class="ttl" :class="{ post: x.kind === 2 }">{{ x.kind === 2 ? 'コミュニティ投稿' : vTitle(x.v) }}</span>
            <a v-if="chHref(x.c)" class="ch" :href="chHref(x.c)" target="_blank" rel="noopener">{{ chName(x.c) }}</a>
            <span v-else class="ch">{{ chName(x.c) }}</span>
          </span>
        </li>
      </ol>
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
.ctrl {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  margin-bottom: 12px;
}
h3 {
  margin: 0;
  font-size: 22px;
  font-weight: 400;
}
.cnt {
  font-size: 13px;
  color: var(--text-secondary);
}
.sp {
  flex: 1;
}
.b {
  border: 1px solid var(--line);
  background: var(--surface-2);
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 13px;
}
.b:disabled {
  opacity: 0.45;
  cursor: default;
}
.date input {
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--text-primary);
  border-radius: 6px;
  padding: 3px 8px;
  font: inherit;
  font-size: 13px;
  color-scheme: light dark;
}
.vh {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.tl {
  list-style: none;
  margin: 0;
  padding: 0 0 0 14px;
  max-height: 480px;
  overflow-y: auto;
  /* タイムラインの線は padding の中に描く：スクロールコンテナは border の外側の丸を切り落とすため */
  background: linear-gradient(var(--line), var(--line)) 6px 0 / 3px 100% no-repeat;
}
li {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  gap: 10px;
  padding: 6px 0 6px 10px;
  position: relative;
}
li::before {
  content: '';
  position: absolute;
  left: -13px;
  top: 13px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--surface-1);
  border: 2px solid var(--text-tertiary);
}
.t {
  font-size: 14px;
  color: var(--text-secondary);
}
.body {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.ttl {
  font-size: 14px;
  overflow-wrap: anywhere;
}
.ch {
  font-size: 12.5px;
  color: var(--text-tertiary);
}
.badge {
  align-self: flex-start;
  font-size: 11px;
  line-height: 1;
  padding: 3px 7px;
  border-radius: 4px;
  margin-bottom: 2px;
  color: var(--surface-1);
  background: var(--s2);
}
.post {
  color: var(--text-secondary);
}
</style>
