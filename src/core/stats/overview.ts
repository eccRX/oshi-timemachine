import type { Counts } from './counts'
import type { Ctx } from './select'

export interface Overview {
  total: number
  music: number
  videos: number
  channels: number
  oneTimers: number
  activeDays: number
  /** 選んだ年のうち、データの範囲内にある日数の合計 */
  spanDays: number
  perDay: number
  /** 1 年だけを選んでいて、データに前年があるとき：前年の同じ条件での数値 */
  prev: { y: number; total: number; channels: number } | null
}

const dayOf = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m, d) / 86400000)

export function computeOverview(ctx: Ctx, b: Counts): Overview {
  const { ds, d, f, g, W } = ctx
  let music = 0
  for (const i of W) if (ds.k[i] === 1) music++
  let videos = 0
  for (const n of b.vc) if (n > 0) videos++
  let channels = 0
  let oneTimers = 0
  for (const n of b.cc) {
    if (n > 0) channels++
    if (n === 1) oneTimers++
  }
  let spanDays = 0
  f.years.forEach((y) => {
    const a = Math.max(d.minDI, dayOf(y, 0, 1))
    const z = Math.min(d.maxDI, dayOf(y, 11, 31))
    if (z >= a) spanDays += z - a + 1
  })
  let prev: Overview['prev'] = null
  if (f.years.size === 1) {
    const y = [...f.years][0] - 1
    if (d.years.includes(y)) {
      const only = f.filterOnly && f.sel.length > 0
      const sel = new Set(f.sel)
      const chs = new Set<number>()
      let total = 0
      for (let i = 0; i < ds.tm.length; i++) {
        if (d.Y[i] !== y || !g.inc[i] || (only && !sel.has(ds.c[i]))) continue
        total++
        if (ds.c[i] >= 0) chs.add(ds.c[i])
      }
      prev = { y, total, channels: chs.size }
    }
  }
  return {
    total: W.length,
    music,
    videos,
    channels,
    oneTimers,
    activeDays: b.dayMap.size,
    spanDays,
    perDay: spanDays ? W.length / spanDays : 0,
    prev,
  }
}
