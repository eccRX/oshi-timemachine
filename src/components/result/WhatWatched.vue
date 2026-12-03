<script setup lang="ts">
import { computed } from 'vue'
import type { Stats } from '../../core/stats'
import { AGENCIES } from '../../core/classify/agency'
import { GENRES } from '../../core/classify/genre'
import { LANGS } from '../../core/classify/lang'
import { SLOTS } from '../../core/stats/select'
import Card from '../ui/Card.vue'
import SectionHead from '../ui/SectionHead.vue'
import Donut from '../charts/Donut.vue'

const props = defineProps<{ s: Stats }>()

type Item = { k: string; n: number; color: string }
/** 固定色のある分類は回数順に並べ、色のないものは「その他」にまとめて最後に置く */
function fold(counts: number[], names: readonly string[], colors: (string | null)[], otherName: string): Item[] {
  const out: Item[] = []
  let other = 0
  counts.forEach((n, k) => {
    if (!n) return
    if (colors[k]) out.push({ k: names[k], n, color: colors[k]! })
    else other += n
  })
  out.sort((a, b) => b.n - a.n)
  if (other) out.push({ k: otherName, n: other, color: '--other' })
  return out
}
// 色は分類に固定：GENRES の先頭 8 件、AGENCIES の先頭 8 件、LANGS の先頭 4 件にそれぞれ専用の slot がある
const genreColors = GENRES.map((_, k) => (k < 8 && GENRES[k] !== '削除済み動画' ? SLOTS[k] : null))
const genres = computed(() => fold(props.s.genres, GENRES, genreColors, 'その他'))
// agencies[0] = 個人勢・その他、agencies[i+1] = AGENCIES[i]
const agencies = computed(() =>
  fold(props.s.agencies, ['個人勢・その他', ...AGENCIES], [null, ...AGENCIES.map((_, k) => (k < 8 ? SLOTS[k] : null))], '個人勢・その他'),
)
const langs = computed(() => fold(props.s.langs, LANGS, LANGS.map((_, k) => (k < 4 ? SLOTS[k] : null)), 'その他'))
</script>

<template>
  <section aria-labelledby="h-what">
    <SectionHead id="h-what" title="ジャンル・事務所・言語" sub="タイトルやチャンネル名のキーワードから推定" />
    <div class="g3">
      <Card title="ジャンル"><Donut :items="genres" aria="ジャンル" /></Card>
      <Card title="事務所・グループ"><Donut :items="agencies" aria="事務所・グループ" /></Card>
      <Card title="タイトルの言語"><Donut :items="langs" aria="タイトルの言語" /></Card>
    </div>
  </section>
</template>

<style scoped>
.g3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
@media (max-width: 900px) {
  .g3 {
    grid-template-columns: 1fr;
  }
}
</style>
