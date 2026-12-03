<script setup lang="ts">
// サイト全体で 1 つだけのツールチップ。内容は要素の data-tip からだけ取る（tipA() で生成し、動的な文字列は esc() 済み）
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { sanitizeTip } from '../../core/format'

const el = ref<HTMLDivElement | null>(null)
let shown = false

function hideCross() {
  document.querySelectorAll<SVGLineElement>('.xh').forEach((l) => (l.style.opacity = '0'))
}
function show(t: Element, x: number, y: number) {
  const box = el.value
  if (!box) return
  box.innerHTML = sanitizeTip(t.getAttribute('data-tip') ?? '')
  box.style.opacity = '1'
  shown = true
  hideCross()
  const dx = (t as HTMLElement).dataset?.x ?? t.getAttribute('data-x')
  if (dx) {
    const l = t.closest('svg')?.querySelector<SVGLineElement>('.xh')
    if (l) {
      l.setAttribute('x1', dx)
      l.setAttribute('x2', dx)
      l.style.opacity = '1'
    }
  }
  place(x, y)
}
function hide() {
  if (!el.value) return
  el.value.style.opacity = '0'
  shown = false
  hideCross()
}
function place(cx: number, cy: number) {
  const box = el.value
  if (!box) return
  const w = box.offsetWidth, h = box.offsetHeight
  let x = cx + 14, y = cy + 14
  if (x + w > innerWidth - 8) x = Math.max(8, cx - w - 14)
  if (y + h > innerHeight - 8) y = Math.max(8, cy - h - 14)
  box.style.left = x + 'px'
  box.style.top = y + 'px'
}

const onOver = (e: MouseEvent) => {
  const t = (e.target as Element | null)?.closest?.('[data-tip]')
  if (t) show(t, e.clientX, e.clientY)
  else hide()
}
const onMove = (e: MouseEvent) => {
  if (shown) place(e.clientX, e.clientY)
}
// タッチ操作：タップで表示、ほかの場所をタップで閉じる
const onPointer = (e: PointerEvent) => {
  if (e.pointerType === 'mouse') return
  const t = (e.target as Element | null)?.closest?.('[data-tip]')
  if (t) show(t, e.clientX, e.clientY)
  else hide()
}

onMounted(() => {
  document.addEventListener('mouseover', onOver)
  document.addEventListener('mousemove', onMove, { passive: true })
  document.addEventListener('pointerdown', onPointer)
  document.addEventListener('scroll', hide, { passive: true })
})
onBeforeUnmount(() => {
  document.removeEventListener('mouseover', onOver)
  document.removeEventListener('mousemove', onMove)
  document.removeEventListener('pointerdown', onPointer)
  document.removeEventListener('scroll', hide)
})
</script>

<template>
  <div ref="el" class="tip" role="tooltip" />
</template>

<style scoped>
.tip {
  position: fixed;
  left: 0;
  top: 0;
  pointer-events: none;
  z-index: 100;
  background: var(--text-primary);
  color: var(--bg);
  font-size: 12.5px;
  line-height: 1.5;
  padding: 7px 10px;
  border-radius: 6px;
  max-width: 340px;
  opacity: 0;
  transition: opacity 0.08s;
  box-shadow: 0 6px 24px rgb(0 0 0 / 0.2);
}
.tip :deep(.sw) {
  margin-right: 6px;
}
</style>
