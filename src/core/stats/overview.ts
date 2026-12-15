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
  /**
   * 1 年だけを選んでいて、データに前年があるとき：前年の同じ条件・同じ月日の範囲での数値。
   * 選んだ年が途中まで（書き出しが年の途中）なら前年も同じ月日まで。前年のデータがその範囲を覆っていなければ null
   */
  prev: { y: number; total: number; channels: number; partial: boolean } | null
}

const dayOf = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m, d) / 86400000)

/** DI（1970-01-01 からの日数）を別の年の同じ月日へ。2/29 は平年なら 2/28 */
function sameDayIn(di: number, y: number): number {
  const dt = new Date(di * 86400000)
  const m = dt.getUTCMonth()
  const day = Math.min(dt.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate())
  return dayOf(y, m, day)
}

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
    const cur = [...f.years][0]
    const y = cur - 1
    // 今年が途中までしかないと、前年をまるごと比べると大きく減って見える → 同じ月日の範囲どうしで比べる
    const a = Math.max(d.minDI, dayOf(cur, 0, 1))
    const z = Math.min(d.maxDI, dayOf(cur, 11, 31))
    const pa = sameDayIn(a, y)
    const pz = sameDayIn(z, y)
    // 前年のデータが範囲の途中から始まっている（履歴の最初の年）なら、比べると大きく増えて見えるので出さない
    if (d.years.includes(y) && z >= a && d.minDI <= pa) {
      const only = f.filterOnly && f.sel.length > 0
      const sel = new Set(f.sel)
      const chs = new Set<number>()
      let total = 0
      for (let i = 0; i < ds.tm.length; i++) {
        if (d.Y[i] !== y || d.DI[i] < pa || d.DI[i] > pz || !g.inc[i] || (only && !sel.has(ds.c[i]))) continue
        total++
        if (ds.c[i] >= 0) chs.add(ds.c[i])
      }
      prev = { y, total, channels: chs.size, partial: pa !== dayOf(y, 0, 1) || pz !== dayOf(y, 11, 31) }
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
