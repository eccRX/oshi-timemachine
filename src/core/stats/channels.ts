import { topK } from '../derive'
import type { Counts } from './counts'
import type { Ctx } from './select'
import type { TimeStats } from './time'

export interface ChannelStats {
  topCh: number[]
  yearTop: { y: number; top: [number, number][] }[]
  /** 選んだ年に初めて登場したチャンネル（データの最初の年は除く：その年はすべてが「新しい」ため） */
  newLoves: number[]
  numa: { c: number; days: number; from: number; to: number }[]
  gobu: { c: number; gap: number; n: number; last: number }[]
  kaikin: { c: number; m: number; n: number }[]
  champ: { m: number; c: number; n: number; tot: number }[]
  lifeCurves: { c: number; vals: number[] }[]
  /** 期間内の最後の記録の DI（ご無沙汰の基準日） */
  endD: number
  /** 記録のある月の数 */
  mTot: number
}

export function computeChannels(ctx: Ctx, b: Counts, t: TimeStats): ChannelStats {
  const { ds, d, g, f, W } = ctx
  const nch = ds.channels.length
  const topCh = topK(b.cc, 20)

  const yearTop = [...b.yrCh.keys()]
    .sort((x, y) => x - y)
    .map((y) => ({ y, top: topK(b.yrCh.get(y)!, 3).map((c) => [c, b.yrCh.get(y)![c]] as [number, number]) }))

  const firstYear = d.years[0]
  const nl = Int32Array.from(b.cc, (n, c) => (f.years.has(g.chFirstYear[c]) && g.chFirstYear[c] !== firstYear ? n : 0))
  const newLoves = topK(nl, 8)

  const cnt = new Int32Array(nch)
  const fst = new Int32Array(nch).fill(-1)
  const reach = new Int32Array(nch).fill(-1)
  const lastD = new Int32Array(nch)
  const lastM = new Int32Array(nch).fill(-1)
  const monAct = new Int32Array(nch)
  for (const i of W) {
    const c = ds.c[i]
    if (c < 0) continue
    cnt[c]++
    if (cnt[c] === 1) fst[c] = d.DI[i]
    if (cnt[c] === 100) reach[c] = d.DI[i]
    lastD[c] = d.DI[i]
    if (d.MI[i] !== lastM[c]) {
      lastM[c] = d.MI[i]
      monAct[c]++
    }
  }
  const numa: ChannelStats['numa'] = []
  for (let c = 0; c < nch; c++) if (reach[c] >= 0) numa.push({ c, days: reach[c] - fst[c] + 1, from: fst[c], to: reach[c] })
  numa.sort((x, y) => x.days - y.days)

  const endD = d.DI[W[W.length - 1]]
  const gobu: ChannelStats['gobu'] = []
  for (let c = 0; c < nch; c++) if (b.cc[c] >= 50 && endD - lastD[c] >= 60) gobu.push({ c, gap: endD - lastD[c], n: b.cc[c], last: lastD[c] })
  gobu.sort((x, y) => y.n - x.n)

  const kaikin: ChannelStats['kaikin'] = []
  for (let c = 0; c < nch; c++) if (monAct[c] > 0) kaikin.push({ c, m: monAct[c], n: b.cc[c] })
  kaikin.sort((x, y) => y.m - x.m || y.n - x.n)

  const champ = t.months
    .filter((m) => b.monCh.has(m))
    .map((m) => {
      let bc = -1
      let bn = 0
      b.monCh.get(m)!.forEach((n, c) => {
        if (n > bn) [bn, bc] = [n, c]
      })
      return { m, c: bc, n: bn, tot: b.monMap.get(m) ?? 0 }
    })

  const lifeCurves = topCh.slice(0, 12).map((c) => ({ c, vals: t.months.map((m) => b.monCh.get(m)?.get(c) ?? 0) }))

  return {
    topCh,
    yearTop,
    newLoves,
    numa: numa.slice(0, 8),
    gobu: gobu.slice(0, 8),
    kaikin: kaikin.slice(0, 8),
    champ,
    lifeCurves,
    endD,
    mTot: t.months.filter((m) => b.monMap.has(m)).length,
  }
}
