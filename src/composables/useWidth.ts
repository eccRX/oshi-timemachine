import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** ResizeObserver でコンテナの幅を測る（グラフは幅に合わせて座標を計算し直す。一度きりで固定しない） */
export function useWidth(el: Ref<HTMLElement | null>, fallback = 900) {
  const width = ref(fallback)
  let ro: ResizeObserver | null = null
  onMounted(() => {
    if (!el.value) return
    width.value = el.value.clientWidth || fallback
    ro = new ResizeObserver((es) => {
      const w = Math.round(es[0].contentRect.width)
      if (w && w !== width.value) width.value = w
    })
    ro.observe(el.value)
  })
  onBeforeUnmount(() => ro?.disconnect())
  return width
}
