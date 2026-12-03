import type { Ctx } from './select'

/** 各集計モジュールで共通の基本カウント（W：動画＋Music だけ） */
export interface Counts {
  vc: Int32Array
  cc: Int32Array
  dayMap: Map<number, number>
  monMap: Map<number, number>
  heat: number[][]
  monCh: Map<number, Map<number, number>>
  yrCh: Map<number, Int32Array>
}

export function computeCounts(ctx: Ctx): Counts {
  const { ds, d, W } = ctx
  const nch = ds.channels.length
  const vc = new Int32Array(ds.videos.length)
  const cc = new Int32Array(nch)
  const dayMap = new Map<number, number>()
  const monMap = new Map<number, number>()
  const heat = Array.from({ length: 7 }, () => new Array<number>(24).fill(0))
  const monCh = new Map<number, Map<number, number>>()
  const yrCh = new Map<number, Int32Array>()
  for (const i of W) {
    const v = ds.v[i]
    const c = ds.c[i]
    const m = d.MI[i]
    if (v >= 0) vc[v]++
    if (c >= 0) {
      cc[c]++
      let mm = monCh.get(m)
      if (!mm) monCh.set(m, (mm = new Map()))
      mm.set(c, (mm.get(c) ?? 0) + 1)
      let yy = yrCh.get(d.Y[i])
      if (!yy) yrCh.set(d.Y[i], (yy = new Int32Array(nch)))
      yy[c]++
    }
    dayMap.set(d.DI[i], (dayMap.get(d.DI[i]) ?? 0) + 1)
    monMap.set(m, (monMap.get(m) ?? 0) + 1)
    heat[d.WD[i]][d.HR[i]]++
  }
  return { vc, cc, dayMap, monMap, heat, monCh, yrCh }
}
