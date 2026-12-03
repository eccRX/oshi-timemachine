<script setup lang="ts">
// シェア画像：canvas で描いて、サーバーを通さずに共有する。
// X の投稿画面（intent）は URL で画像を渡せないので、端末ごとに次のどれかで画像を持ち込む：
//   スマホ：Web Share（共有メニューで X を選ぶと画像つきの投稿画面になる）
//   PC：クリップボードにコピーして X を開く（投稿欄で貼り付け）。PC の Web Share は OS の共有メニューが出るだけで X に届かないので使わない
//   どちらも使えない：ダウンロードして X を開く
// 他のサイトのように OG 画像でリンクに画像を付けるには画像をサーバーに置く必要があり、「送信しない」約束と両立しないのでやらない
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { Stats } from '../../core/stats'
import { topK } from '../../core/derive'
import { unitFor, watchedUnits } from '../../core/stats/units'
import { fmt } from '../../core/format'
import { useResult } from '../../composables/useFilter'
import { useTheme } from '../../composables/useTheme'
import UnitButtons from '../result/UnitButtons.vue'
import { CARD_KINDS, HAS_TITLES, PICK_RANGE, buildCardModel, periodLabel, shareText, type CardKind } from './cards'
import { drawCard, siteUrl } from './draw'
import { createLatest } from './latest'

const props = defineProps<{ s: Stats }>()
const open = defineModel<boolean>({ required: true })
const { ds, f, g, ctx, chName } = useResult()
const { isDark } = useTheme()

const kind = ref<CardKind>('year')
const hideNames = ref(false)
const theme = ref<'light' | 'dark'>(isDark() ? 'dark' : 'light')
const channels = computed(() => {
  const top = topK(props.s.cc, 20)
  return [...f.sel.filter((c) => !top.includes(c)), ...top]
})
const channel = ref<number>(f.sel[0] ?? props.s.topCh[0])
/** よく見返した動画の並べ方：まとめて 1 つの順位にするか、チャンネルごとの列にするか（列のほうは replaysBy） */
const split = ref(false)
const ck = computed<CardKind>(() => (kind.value === 'replays' && split.value ? 'replaysBy' : kind.value))

// compare／ranking／replays で並べるチャンネル（カードの種類ごとに別々に持つ）
const range = computed(() => PICK_RANGE[ck.value])
const countable = (c: number) => g.value.chTotal[c] > 0
const usable = computed(() => watchedUnits(ds).map((u) => ({ ...u, chs: u.chs.filter(countable) })))
const firstUnit = usable.value.find((u) => u.chs.length >= 2)
const firstFull = firstUnit && watchedUnits(ds).find((u) => u.name === firstUnit.name)
const picks = ref<Partial<Record<CardKind, number[]>>>({
  compare: f.sel.length >= 2 ? f.sel.slice(0, 4) : props.s.topCh.slice(0, 3),
  ranking: firstUnit ? [...firstUnit.chs] : f.sel.length >= 2 ? [...f.sel] : props.s.topCh.slice(0, 10),
  replays: f.sel.length ? f.sel.slice(0, 8) : props.s.topCh.slice(0, 1),
  replaysBy: f.sel.length >= 2 ? f.sel.slice(0, 3) : props.s.topCh.slice(0, 2),
})
const cur = computed(() => picks.value[ck.value] ?? [])
const unit = computed(() => unitFor(cur.value, usable.value))
/** グループで選んだときに、集計の対象外で入れられなかったメンバーの数（カードの種類ごと） */
const skippedBy = ref<Partial<Record<CardKind, number>>>({ ranking: firstUnit && firstFull ? firstFull.chs.length - firstUnit.chs.length : 0 })
const skipped = computed(() => skippedBy.value[ck.value] ?? 0)
const ready = computed(() => !range.value || cur.value.length >= range.value.min)
const pickList = computed(() => {
  const top = topK(props.s.cc, 20)
  return [...top, ...cur.value.filter((c) => !top.includes(c))]
})
function togglePick(c: number) {
  const a = [...cur.value]
  const k = a.indexOf(c)
  if (k >= 0) a.splice(k, 1)
  else if (a.length < (range.value?.max ?? 0)) a.push(c)
  picks.value[ck.value] = a
  skippedBy.value[ck.value] = 0
}
function pickUnit(chs: number[], _name: string, n: number) {
  picks.value[ck.value] = [...chs]
  skippedBy.value[ck.value] = n
}
// 並べ方を切り替えても、選んだチャンネルはできるだけ引き継ぐ（列は 3 つまで）
watch(split, (on) => {
  const from = picks.value[on ? 'replays' : 'replaysBy'] ?? []
  if (on && from.length >= 2) picks.value.replaysBy = from.slice(0, 3)
  if (!on && from.length) picks.value.replays = [...from]
  skippedBy.value.replays = skippedBy.value.replaysBy = 0
})
// ダイアログは結果ページと一緒に作られるので、開くたびにページで選んでいるチャンネルを比較・見返した動画の初期値にする
watch(open, (v) => {
  if (v && f.sel.length >= 2) {
    picks.value.compare = f.sel.slice(0, 4)
    skippedBy.value.compare = 0
  }
  if (v && f.sel.length) {
    picks.value.replays = f.sel.slice(0, 8)
    skippedBy.value.replays = 0
  }
  if (v && f.sel.length >= 2) {
    picks.value.replaysBy = f.sel.slice(0, 3)
    skippedBy.value.replaysBy = 0
  }
})

const dlg = ref<HTMLDialogElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const blob = ref<Blob | null>(null)
const busy = ref(false)

const model = computed(() =>
  buildCardModel(ck.value, props.s, ctx.value, { hideNames: hideNames.value, channel: channel.value, channels: cur.value, unit: unit.value }),
)
const text = computed(() => shareText(periodLabel(props.s), siteUrl()))
const intent = computed(() => 'https://x.com/intent/post?text=' + encodeURIComponent(text.value))
const fileName = computed(() => `oshi-timemachine-${ck.value}.png`)
const canShareFile = ref(false)
const coarse = matchMedia('(pointer: coarse)').matches
const canCopy = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write
const mode = computed(() => (canShareFile.value && coarse ? 'share' : canCopy ? 'copy' : 'download'))
/** copy モードの結果。blocked = コピーはできたがポップアップが止められた（リンクを出す） */
const copied = ref<'idle' | 'done' | 'blocked' | 'failed'>('idle')
watch(blob, () => (copied.value = 'idle'))

// 描画は別の canvas に行い、最新のリクエストの分だけプレビューへ写す。
// 描画中は blob が null なので、保存・共有で前の画像（名前を隠す前など）が出ることはない
const render = createLatest(
  async (x: { m: typeof model.value; th: 'light' | 'dark' }) => {
    const off = document.createElement('canvas')
    await drawCard(off, x.m, x.th)
    const b = await new Promise<Blob | null>((r) => off.toBlob(r, 'image/png'))
    if (!b) throw new Error('toBlob failed')
    return { off, b }
  },
  (st) => {
    busy.value = st.busy
    blob.value = st.result?.b ?? null
    const cv = canvas.value
    if (st.result && cv) {
      cv.width = st.result.off.width
      cv.height = st.result.off.height
      cv.getContext('2d')!.drawImage(st.result.off, 0, 0)
    }
    canShareFile.value = !!blob.value && !!navigator.canShare?.({ files: [new File([blob.value], fileName.value, { type: 'image/png' })] })
  },
)
function redraw() {
  if (open.value) render({ m: model.value, th: theme.value })
}
watch([model, theme, open], redraw, { flush: 'post' })

watch(
  open,
  (v) => {
    if (v) dlg.value?.showModal()
    else dlg.value?.close()
  },
  { flush: 'post' },
)

let url = ''
function download() {
  if (!blob.value || busy.value) return
  URL.revokeObjectURL(url)
  url = URL.createObjectURL(blob.value)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName.value
  a.click()
}
async function share() {
  if (!blob.value || busy.value) return
  try {
    await navigator.share({ files: [new File([blob.value], fileName.value, { type: 'image/png' })], text: text.value })
  } catch {
    /* ユーザーがキャンセルした */
  }
}
function openX() {
  // noopener を付けると戻り値が常に null になり、ブロックされたか判定できない
  const w = window.open(intent.value, '_blank')
  if (w) w.opener = null
  return !!w
}
async function copyAndOpen() {
  if (!blob.value || busy.value) return
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob.value })])
    copied.value = openX() ? 'done' : 'blocked'
  } catch {
    // コピーが拒否された（権限・ブラウザの制限）：保存に切り替える
    copied.value = 'failed'
    download()
    openX()
  }
}
onBeforeUnmount(() => URL.revokeObjectURL(url))
</script>

<template>
  <dialog ref="dlg" class="share" aria-labelledby="share-h" @close="open = false" @click.self="open = false">
    <div class="in">
      <header>
        <h2 id="share-h">シェア画像をつくる</h2>
        <button type="button" class="x" aria-label="閉じる" @click="open = false">×</button>
      </header>
      <div class="opts">
        <fieldset class="kinds">
          <legend>画像の種類</legend>
          <label v-for="k in CARD_KINDS" :key="k.kind" :class="{ on: kind === k.kind }">
            <input v-model="kind" type="radio" name="kind" :value="k.kind" />{{ k.label }}
          </label>
        </fieldset>
        <fieldset v-if="kind === 'replays'" class="kinds">
          <legend>並べ方</legend>
          <label :class="{ on: !split }"><input v-model="split" type="radio" name="split" :value="false" />まとめて Top 10</label>
          <label :class="{ on: split }"><input v-model="split" type="radio" name="split" :value="true" />チャンネルごとに Top 5</label>
        </fieldset>
        <label v-if="kind === 'encounter'" class="row">
          チャンネル
          <select v-model="channel">
            <option v-for="c in channels" :key="c" :value="c">{{ chName(c) }}</option>
          </select>
        </label>
        <div v-if="range" class="picks">
          <p class="plab">
            並べるチャンネル
            <span>{{ range.max === Infinity ? `${range.min} チャンネル以上` : `${range.min}〜${range.max} チャンネル` }}（{{ cur.length }} 選択中）</span>
            <button type="button" class="link" :disabled="!cur.length" @click="((picks[ck] = []), (skippedBy[ck] = 0))">選択を解除</button>
          </p>
          <UnitButtons :max="range.max" :active="unit" @pick="pickUnit" />
          <p v-if="skipped" class="note">{{ skipped }} チャンネルは集計の対象外（見た回数が少ない、など）なので入れていません。</p>
          <div class="pk-list">
            <button
              v-for="c in pickList"
              :key="c"
              type="button"
              class="pk"
              :aria-pressed="cur.includes(c)"
              :disabled="!cur.includes(c) && cur.length >= range.max"
              @click="togglePick(c)"
            >
              {{ chName(c) }}<small class="dot">{{ fmt(s.cc[c] ?? 0) }}</small>
            </button>
          </div>
        </div>
        <div class="row">
          <label><input v-model="hideNames" type="checkbox" /> {{ HAS_TITLES.includes(ck) ? 'チャンネル名と動画タイトルを隠す' : 'チャンネル名を隠す' }}</label>
          <span class="th">
            <label><input v-model="theme" type="radio" name="th" value="light" /> ライト</label>
            <label><input v-model="theme" type="radio" name="th" value="dark" /> ダーク</label>
          </span>
        </div>
      </div>
      <div class="pv" :aria-busy="busy">
        <canvas ref="canvas" role="img" :aria-label="`${model.heading}（${model.period}）のシェア画像のプレビュー`" />
      </div>
      <p v-if="HAS_TITLES.includes(ck) && !hideNames" class="note">この画像には動画のタイトルが入ります。日時は入りません。</p>
      <p v-else class="note">動画のタイトルや日時は画像に入りません。日付は月単位までです。</p>
      <div class="act">
        <button v-if="mode === 'share'" type="button" class="pri" :disabled="!blob || busy || !ready" @click="share">画像を共有する</button>
        <button v-else-if="mode === 'copy'" type="button" class="pri" :disabled="!blob || busy || !ready" @click="copyAndOpen">
          画像をコピーして X を開く
        </button>
        <a
          v-else
          :href="blob && !busy && ready ? intent : undefined"
          target="_blank"
          rel="noopener"
          :class="['pri', { off: !blob || busy || !ready }]"
          :aria-disabled="!blob || busy || !ready"
          @click="download"
          >画像を保存して X を開く</a
        >
        <button type="button" class="sec" :disabled="!blob || busy || !ready" @click="download">画像を保存</button>
      </div>
      <p class="note" role="status">
        <template v-if="!ready">チャンネルを {{ range?.min }} つ以上選んでください。</template>
        <template v-else-if="mode === 'share'">共有先で X を選ぶと、画像つきの投稿画面が開きます。</template>
        <template v-else-if="copied === 'blocked'">
          画像をコピーしました。<a :href="intent" target="_blank" rel="noopener">X の投稿画面を開く</a>と、投稿欄で Ctrl+V（Mac は ⌘V）で貼り付けられます。
        </template>
        <template v-else-if="copied === 'failed'">コピーできなかったので画像を保存しました。X の投稿画面で、保存した画像を添付してください。</template>
        <template v-else-if="mode === 'copy'">X の投稿画面が開いたら、投稿欄で Ctrl+V（Mac は ⌘V）を押すと画像を貼り付けられます。</template>
        <template v-else>X の投稿画面が開いたら、保存した画像を投稿に添付してください。</template>
      </p>
    </div>
  </dialog>
</template>

<style scoped>
.share {
  /* Tailwind の preflight が全要素の margin を 0 にするため、dialog の既定の中央寄せ（margin: auto）を戻す */
  margin: auto;
  border: 0;
  padding: 0;
  border-radius: 12px;
  background: var(--surface-1);
  color: var(--text-primary);
  width: min(860px, calc(100vw - 24px));
  max-height: calc(100dvh - 24px);
}
.share::backdrop {
  background: rgb(8 14 24 / 0.6);
}
.in {
  padding: 18px 22px 20px;
  display: grid;
  gap: 12px;
}
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
}
.x {
  border: 0;
  background: none;
  font-size: 26px;
  line-height: 1;
  color: var(--text-secondary);
}
.opts {
  display: grid;
  gap: 10px;
}
.kinds {
  border: 0;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.kinds legend {
  font-size: 12.5px;
  color: var(--text-tertiary);
  margin-bottom: 6px;
}
.kinds label {
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 5px 14px;
  font-size: 13.5px;
  cursor: pointer;
}
.kinds label.on {
  background: var(--text-primary);
  color: var(--surface-1);
  border-color: var(--text-primary);
}
.kinds label:has(input:focus-visible) {
  outline: 2px solid var(--bar);
  outline-offset: 2px;
}
.kinds input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  align-items: center;
  font-size: 13.5px;
}
.th {
  display: inline-flex;
  gap: 12px;
}
.picks {
  display: grid;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
}
.plab {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  font-size: 13.5px;
  font-weight: 700;
}
.plab span {
  font-size: 12.5px;
  font-weight: 400;
  color: var(--text-tertiary);
}
.link {
  margin-left: auto;
  border: 0;
  background: none;
  padding: 0;
  font-size: 12.5px;
  color: var(--text-secondary);
  text-decoration: underline;
}
.pk-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-height: 168px;
  overflow-y: auto;
}
.pk {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  max-width: 240px;
  border: 1px solid var(--line);
  background: var(--surface-1);
  color: var(--text-primary);
  border-radius: 999px;
  padding: 3px 11px;
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pk[aria-pressed='true'] {
  border-color: var(--text-primary);
  background: var(--text-primary);
  color: var(--surface-1);
}
.pk[aria-pressed='true'] small {
  color: inherit;
  opacity: 0.75;
}
.pk:disabled {
  opacity: 0.45;
  cursor: default;
}
.pk small {
  font-size: 11px;
  color: var(--text-tertiary);
}
select {
  border: 1px solid var(--line);
  background: var(--surface-1);
  color: var(--text-primary);
  border-radius: 6px;
  padding: 5px 8px;
  font: inherit;
  max-width: 100%;
}
.pv canvas {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 1200 / 675;
  border-radius: 6px;
  box-shadow: 0 0 0 1px var(--line);
}
.pv[aria-busy='true'] canvas {
  opacity: 0.6;
}
.note {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-tertiary);
}
.act {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.pri,
.sec {
  border-radius: 6px;
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
}
.pri {
  border: 1px solid var(--text-primary);
  background: var(--text-primary);
  color: var(--surface-1);
}
.sec {
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--text-primary);
}
.note a {
  color: var(--text-primary);
  font-weight: 700;
}
a.off {
  opacity: 0.5;
  pointer-events: none;
}
button:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
