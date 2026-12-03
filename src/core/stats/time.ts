import { bandOf } from '../format'
import { topK } from '../derive'
import type { Counts } from './counts'
import type { Ctx } from './select'

export interface Top {
  c: number
  n: number
  tot: number
}

export interface TimeStats {
  /** 選んだ年のうち、データの範囲内にある月（MI） */
  months: number[]
  hours: number[]
  weekday: number[]
  bandTop: (Top | null)[]
  wdTop: (Top | null)[]
}

export function monthsList(ctx: Ctx): number[] {
  const { d, f } = ctx
  const n = d.MI.length
  if (!n) return []
  const out: number[] = []
  for (let m = d.MI[0]; m <= d.MI[n - 1]; m++) if (f.years.has(Math.floor(m / 12))) out.push(m)
  return out
}

function topOf(arr: Int32Array): Top | null {
  const t = topK(arr, 1)[0]
  if (t === undefined) return null
  let tot = 0
  for (const x of arr) tot += x
  return { c: t, n: arr[t], tot }
}

export function computeTime(ctx: Ctx, b: Counts): TimeStats {
  const { ds, d, W } = ctx
  const nch = ds.channels.length
  const band = Array.from({ length: 5 }, () => new Int32Array(nch))
  const wdc = Array.from({ length: 7 }, () => new Int32Array(nch))
  for (const i of W) {
    const c = ds.c[i]
    if (c < 0) continue
    band[bandOf(d.HR[i])][c]++
    wdc[d.WD[i]][c]++
  }
  return {
    months: monthsList(ctx),
    hours: Array.from({ length: 24 }, (_, h) => b.heat.reduce((a, r) => a + r[h], 0)),
    weekday: b.heat.map((r) => r.reduce((a, x) => a + x, 0)),
    bandTop: band.map(topOf),
    wdTop: wdc.map(topOf),
  }
}
