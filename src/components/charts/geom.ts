// 圖表共用的幾何小工具（照舊站的 roundTop / axisY）
import { niceStep } from '../../core/format'

export function roundTop(x: number, y: number, w: number, h: number, r: number): string {
  if (h <= 0) return ''
  r = Math.min(r, w / 2, h)
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

/** Y 軸刻度：回傳 [值, y 座標] 與最上方的值 */
export function yAxis(max: number, top: number, ih: number) {
  const step = niceStep(Math.max(max, 1e-9) / 4)
  const hi = Math.max(step, Math.ceil(max / step) * step)
  const ticks: { v: number; y: number }[] = []
  for (let v = 0; v <= hi + 1e-9; v += step) ticks.push({ v, y: top + ih - (ih * v) / hi })
  return { hi, ticks }
}

export const path = (pts: [number, number][]) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')
