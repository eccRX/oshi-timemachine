<script setup lang="ts">
// シェア画像：canvas で描いて、Web Share か「ダウンロード＋X の投稿画面」で共有する
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { Stats } from '../../core/stats'
import { topK } from '../../core/derive'
import { useResult } from '../../composables/useFilter'
import { useTheme } from '../../composables/useTheme'
import { CARD_KINDS, buildCardModel, periodLabel, shareText, type CardKind } from './cards'
import { drawCard, siteUrl } from './draw'
import { createLatest } from './latest'

const props = defineProps<{ s: Stats }>()
const open = defineModel<boolean>({ required: true })
const { f, ctx, chName } = useResult()
const { isDark } = useTheme()

const kind = ref<CardKind>('year')
const hideNames = ref(false)
const theme = ref<'light' | 'dark'>(isDark() ? 'dark' : 'light')
const channels = computed(() => {
  const top = topK(props.s.cc, 20)
  return [...f.sel.filter((c) => !top.includes(c)), ...top]
})
const channel = ref<number>(f.sel[0] ?? props.s.topCh[0])

const dlg = ref<HTMLDialogElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const blob = ref<Blob | null>(null)
const busy = ref(false)

const model = computed(() => buildCardModel(kind.value, props.s, ctx.value, { hideNames: hideNames.value, channel: channel.value }))
const text = computed(() => shareText(periodLabel(props.s), siteUrl()))
const intent = computed(() => 'https://x.com/intent/post?text=' + encodeURIComponent(text.value))
const fileName = computed(() => `oshi-timemachine-${kind.value}.png`)
const canShareFile = ref(false)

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
        <label v-if="kind === 'encounter'" class="row">
          チャンネル
          <select v-model="channel">
            <option v-for="c in channels" :key="c" :value="c">{{ chName(c) }}</option>
          </select>
        </label>
        <div class="row">
          <label><input v-model="hideNames" type="checkbox" /> チャンネル名を隠す</label>
          <span class="th">
            <label><input v-model="theme" type="radio" name="th" value="light" /> ライト</label>
            <label><input v-model="theme" type="radio" name="th" value="dark" /> ダーク</label>
          </span>
        </div>
      </div>
      <div class="pv" :aria-busy="busy">
        <canvas ref="canvas" role="img" :aria-label="`${model.heading}（${model.period}）のシェア画像のプレビュー`" />
      </div>
      <p class="note">動画のタイトルや日時は画像に入りません。日付は月単位までです。</p>
      <div class="act">
        <button v-if="canShareFile" type="button" class="pri" :disabled="!blob || busy" @click="share">画像を共有する</button>
        <a
          :href="blob && !busy ? intent : undefined"
          target="_blank"
          rel="noopener"
          :class="[canShareFile ? 'sec' : 'pri', { off: !blob || busy }]"
          :aria-disabled="!blob || busy"
          @click="download"
          >画像を保存して X に投稿</a
        >
        <button type="button" class="sec" :disabled="!blob || busy" @click="download">画像を保存</button>
      </div>
      <p class="note">X の投稿画面が開いたら、画像はダウンロードされたファイルを投稿に添付してください。</p>
    </div>
  </dialog>
</template>

<style scoped>
.share {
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
a.off {
  opacity: 0.5;
  pointer-events: none;
}
button:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
