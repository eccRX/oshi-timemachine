<script setup lang="ts">
// 乗車券の形をした読み込み欄。読み終えると日付を印字して改札印を押す（サイトで唯一の演出アニメーション）
import { computed, ref } from 'vue'
import { useDataset } from '../../composables/useDataset'
import { dJP, fmt } from '../../core/format'
import ParseError from './ParseError.vue'

defineProps<{ compact?: boolean }>()
const { status, phase, ratio, error, dataset, load } = useDataset()

const input = ref<HTMLInputElement | null>(null)
const over = ref(false)
const PHASE: Record<string, string> = { read: '読み込み中', parse: '履歴を解析中', classify: '分類中' }

const range = computed(() => {
  const ds = dataset.value
  if (!ds || !ds.tm.length) return null
  const a = Math.floor(ds.tm[0] / 1440)
  const b = Math.floor(ds.tm[ds.tm.length - 1] / 1440)
  return { from: dJP(a), to: dJP(b), days: b - a + 1, n: ds.tm.length }
})

function pick(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) load(f)
  ;(e.target as HTMLInputElement).value = ''
}
function drop(e: DragEvent) {
  over.value = false
  const f = e.dataTransfer?.files?.[0]
  if (f) load(f)
}
</script>

<template>
  <section
    id="ticket"
    class="ticket"
    :class="{ over, compact, punched: status === 'ready' }"
    aria-label="履歴ファイルの読み込み"
    @dragover.prevent="over = true"
    @dragleave="over = false"
    @drop.prevent="drop"
  >
    <header class="head">
      <span class="brand">視聴履歴分析</span>
      <span class="kind">乗車券</span>
    </header>

    <div class="route">
      <div class="stop">
        <span class="mark">発</span>
        <span v-if="range" class="dot place">{{ range.from }}</span>
        <span v-else class="place">記録のはじまり</span>
      </div>
      <svg class="arrow h" viewBox="0 0 120 12" aria-hidden="true">
        <path d="M0 6H112" stroke="currentColor" stroke-width="2" />
        <path d="M108 1l8 5-8 5" fill="none" stroke="currentColor" stroke-width="2" />
      </svg>
      <!-- スマホ用の縦向き。横向きを回転させると、レイアウト上の幅が残って線が駅名の枠に重なる -->
      <svg class="arrow v" viewBox="0 0 12 24" aria-hidden="true">
        <path d="M6 0V21" stroke="currentColor" stroke-width="2" />
        <path d="M1 16l5 6 5-6" fill="none" stroke="currentColor" stroke-width="2" />
      </svg>
      <div class="stop">
        <span class="mark">着</span>
        <span v-if="range" class="dot place">{{ range.to }}</span>
        <span v-else class="place">いま</span>
      </div>
    </div>

    <div v-if="status === 'ready' && range" class="printed dot">
      <span>有効 {{ fmt(range.days) }} 日間</span><span>記録 {{ fmt(range.n) }} 件</span>
    </div>

    <div v-else-if="status === 'loading'" class="body" role="status" aria-live="polite">
      <p class="dot">{{ PHASE[phase] }}… {{ Math.round(ratio * 100) }}%</p>
      <div class="meter"><i :style="{ width: `${Math.round(ratio * 100)}%` }" /></div>
    </div>

    <div v-else class="body">
      <p class="lead">watch-history をここにドロップ</p>
      <p class="formats">watch-history.html か watch-history.json を選んでください</p>
      <button type="button" class="pickbtn" @click="input?.click()">ファイルを選ぶ</button>
      <input ref="input" type="file" accept=".html,.htm,.json" hidden @change="pick" />
      <ParseError v-if="status === 'error' && error" :error="error" />
    </div>

    <div class="stripe" aria-hidden="true" />
    <span v-if="status === 'ready'" class="stamp" aria-hidden="true">入鋏</span>
  </section>
</template>

<style scoped>
.ticket {
  position: relative;
  max-width: 640px;
  padding: 22px 28px 0;
  border-radius: 10px;
  color: var(--text-primary);
  background:
    repeating-linear-gradient(45deg, var(--ticket-pattern) 0 1px, transparent 1px 8px),
    repeating-linear-gradient(-45deg, var(--ticket-pattern) 0 1px, transparent 1px 8px),
    var(--ticket);
  /* 左右の切り欠き */
  -webkit-mask: radial-gradient(circle 11px at 0 50%, #0000 98%, #000) left / 51% 100% no-repeat,
    radial-gradient(circle 11px at 100% 50%, #0000 98%, #000) right / 51% 100% no-repeat;
  mask: radial-gradient(circle 11px at 0 50%, #0000 98%, #000) left / 51% 100% no-repeat,
    radial-gradient(circle 11px at 100% 50%, #0000 98%, #000) right / 51% 100% no-repeat;
  outline: 2px dashed transparent;
  outline-offset: -8px;
  /* 改札印は回転・拡大のアニメーションで枠の外にはみ出す。はみ出した分でページが横に揺れないよう切る */
  overflow: hidden;
  transition: outline-color 0.15s;
}
.ticket.over {
  outline-color: var(--stamp);
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-weight: 700;
}
.brand {
  font-size: 14px;
  color: var(--text-secondary);
}
.kind {
  font-size: 22px;
  font-weight: 900;
  letter-spacing: 0.3em;
}
.route {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 16px;
  align-items: center;
  margin: 18px 0 6px;
}
.stop {
  display: flex;
  align-items: center;
  gap: 10px;
}
.mark {
  display: inline-grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 2px solid currentColor;
  border-radius: 4px;
  font-weight: 900;
  font-size: 15px;
}
.place {
  font-size: 22px;
  font-weight: 900;
  line-height: 1.2;
}
.place.dot {
  font-weight: 400;
  font-size: 24px;
}
.arrow {
  width: 100%;
  height: 12px;
  color: var(--text-tertiary);
}
.arrow.v {
  display: none;
}
.body {
  padding: 14px 0 22px;
}
.lead {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
}
.formats {
  margin: 2px 0 14px;
  font-size: 13px;
  color: var(--text-secondary);
}
.pickbtn {
  border: 0;
  border-radius: 6px;
  padding: 10px 20px;
  background: var(--text-primary);
  color: var(--surface-1);
  font-weight: 700;
}
.pickbtn:hover {
  background: var(--stamp);
}
.meter {
  height: 8px;
  background: color-mix(in srgb, var(--text-primary) 12%, transparent);
  border-radius: 4px;
  overflow: hidden;
  margin-top: 6px;
}
.meter i {
  display: block;
  height: 100%;
  background: var(--text-primary);
  transition: width 0.12s linear;
}
.printed {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1.5em;
  padding: 8px 0 18px;
  font-size: 16px;
  color: var(--text-secondary);
}
.stripe {
  height: 16px;
  margin: 0 -28px;
  background: var(--stripe);
}
.stamp {
  position: absolute;
  left: 56%;
  bottom: 22px;
  width: 64px;
  height: 64px;
  display: grid;
  place-items: center;
  border: 3px solid var(--stamp);
  border-radius: 50%;
  color: var(--stamp);
  font-weight: 900;
  font-size: 17px;
  letter-spacing: 0.08em;
  transform: rotate(-14deg);
  animation: punch 0.45s cubic-bezier(0.2, 1.6, 0.4, 1) both;
  opacity: 0.85;
}
@keyframes punch {
  from {
    transform: rotate(-30deg) scale(1.8);
    opacity: 0;
  }
  to {
    transform: rotate(-14deg) scale(1);
    opacity: 0.85;
  }
}
.compact {
  padding-top: 14px;
}
.compact .route {
  margin: 8px 0 2px;
}
.compact .kind {
  font-size: 17px;
}
.compact .place.dot {
  font-size: 18px;
}
.compact .stamp {
  bottom: 20px;
  width: 52px;
  height: 52px;
  font-size: 14px;
}
@media (max-width: 560px) {
  .ticket {
    padding: 18px 18px 0;
  }
  .stripe {
    margin: 0 -18px;
  }
  .route {
    grid-template-columns: 1fr;
    gap: 6px;
  }
  .arrow.h {
    display: none;
  }
  /* 「発」「着」の枠（幅 30px）の中心に合わせる */
  .arrow.v {
    display: block;
    width: 12px;
    height: 24px;
    margin-left: 9px;
  }
  .place.dot {
    font-size: 20px;
  }
  /* スマホでは路線が縦並びになり、右側の中段が空く */
  .stamp,
  .compact .stamp {
    left: auto;
    right: 22px;
    top: 64px;
    bottom: auto;
  }
}
</style>
