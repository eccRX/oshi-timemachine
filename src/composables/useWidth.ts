import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** 用 ResizeObserver 量容器寬度（圖表依寬度重算座標，而不是一次定死） */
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
