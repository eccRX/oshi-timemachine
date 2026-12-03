import type { Ctx } from './select'

export interface ComparePanel {
  c: number
  n: number
  mon: Map<number, number>
  hours: number[]
  wd: number[]
  days: number
  videos: number
  vc: Map<number, number>
  /** 動画 → 最初／最後に見た記録の index */
  vf: Map<number, number>
  vl: Map<number, number>
  night: number
  tv: number
  tn: number
  /** 最長の空白日数 */
  gap: number
  pkM: number
  pkN: number
}

/** 比較欄：選んだ年だけを見る（filterOnly の影響は受けない）。totalW = 選んだ年の動画＋Music の総数 */
export function compareChannels(ctx: Ctx, sel: number[]): { panels: ComparePanel[]; totalW: number } {
  const { ds, d, g, f } = ctx
  const panels = sel.map((c) => {
    const recs = (g.chRecs[c] ?? []).filter((i) => f.years.has(d.Y[i]))
    const mon = new Map<number, number>()
    const hours = new Array<number>(24).fill(0)
    const wd = new Array<number>(7).fill(0)
    const days = new Set<number>()
    const vc = new Map<number, number>()
    const vf = new Map<number, number>()
    const vl = new Map<number, number>()
    let night = 0
    for (const i of recs) {
      mon.set(d.MI[i], (mon.get(d.MI[i]) ?? 0) + 1)
      hours[d.HR[i]]++
      wd[d.WD[i]]++
      days.add(d.DI[i])
      if (d.HR[i] >= 1 && d.HR[i] < 5) night++
      const v = ds.v[i]
      if (v >= 0) {
        vc.set(v, (vc.get(v) ?? 0) + 1)
        if (!vf.has(v)) vf.set(v, i)
        vl.set(v, i)
      }
    }
    let tv = -1
    let tn = 0
    vc.forEach((n, v) => {
      if (n > tn && ds.videos[v].title) [tn, tv] = [n, v]
    })
    const ds_ = [...days].sort((a, b) => a - b)
    let gap = 0
    for (let k = 1; k < ds_.length; k++) gap = Math.max(gap, ds_[k] - ds_[k - 1] - 1)
    let pkM = -1
    let pkN = 0
    mon.forEach((n, m) => {
      if (n > pkN) [pkN, pkM] = [n, m]
    })
    return { c, n: recs.length, mon, hours, wd, days: days.size, videos: vc.size, vc, vf, vl, night, tv, tn, gap, pkM, pkN }
  })
  let totalW = 0
  for (let i = 0; i < ds.tm.length; i++) if (g.inc[i] && f.years.has(d.Y[i])) totalW++
  return { panels, totalW }
}
