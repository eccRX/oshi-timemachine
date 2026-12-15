<script setup lang="ts">
import { computed } from 'vue'
import type { Stats } from '../../core/stats'
import { fmt } from '../../core/format'
import { useResult } from '../../composables/useFilter'

const props = defineProps<{ s: Stats }>()
const { scope } = useResult()

// 選んだ年が途中までのときは、前年も同じ月日の範囲で比べている（同期比）
const diff = (a: number, b: number, p: { y: number; partial: boolean }) =>
  b ? `${p.y}年${p.partial ? '同期' : ''}比 ${a >= b ? '+' : ''}${(((a - b) / b) * 100).toFixed(0)}%` : ''
// 少ないチャンネルを除いていると、全期間では「1 回だけ」が必ず 0 になる。そのときは何を数えているかを書く
const oneNote = (n: number) =>
  n === 0 && scope.minViews > 1 ? `${scope.minViews} 回以上見たチャンネル` : `1回だけ見たのは ${fmt(n)} 個`
const tiles = computed(() => {
  const s = props.s
  return [
    { k: '視聴回数', v: fmt(s.total), d: s.prev ? diff(s.total, s.prev.total, s.prev) : '動画と YouTube Music の合計' },
    { k: '見た動画の数', v: fmt(s.videos), d: `1本あたり平均 ${(s.total / Math.max(1, s.videos)).toFixed(1)} 回` },
    { k: 'チャンネル数', v: fmt(s.channels), d: s.prev ? diff(s.channels, s.prev.channels, s.prev) : oneNote(s.oneTimers) },
    { k: '視聴した日', v: fmt(s.activeDays), d: `${fmt(s.spanDays)} 日中` },
    { k: '1日あたり', v: s.perDay.toFixed(1), d: '回／日' },
  ]
})
</script>

<template>
  <dl class="tiles">
    <div v-for="t in tiles" :key="t.k" class="tile">
      <dt>{{ t.k }}</dt>
      <dd class="v dot">{{ t.v }}</dd>
      <dd class="d">{{ t.d }}</dd>
    </div>
  </dl>
</template>

<style scoped>
/* 切り取り線で区切った 1 枚の券面 */
.tiles {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  margin: 0;
  border-top: 3px solid var(--text-primary);
  border-bottom: 1px solid var(--line);
}
.tile {
  padding: 14px 16px 12px;
  border-left: 2px dashed var(--line);
}
.tile:first-child {
  border-left: 0;
  padding-left: 0;
}
dt {
  font-size: 13px;
  font-weight: 700;
  color: var(--text-secondary);
}
dd {
  margin: 0;
}
.v {
  font-size: 34px;
  line-height: 1.15;
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
}
.d {
  font-size: 12.5px;
  color: var(--text-tertiary);
  margin-top: 2px;
}
@media (max-width: 900px) {
  .tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tile,
  .tile:first-child {
    border-left: 0;
    padding-left: 0;
    border-bottom: 1px dashed var(--line);
  }
  .tile:nth-child(even) {
    border-left: 2px dashed var(--line);
    padding-left: 16px;
  }
  .v {
    font-size: 28px;
  }
}
</style>
