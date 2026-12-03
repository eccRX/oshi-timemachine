import type { GlobalIndex } from '../derive'
import type { Ctx } from './select'

/** チャンネルの「初回視聴」の記録。すべて全期間を基準にする（絞り込みの影響を受けない） */
export interface Profile {
  c: number
  first: number
  /** 初めて見る直前 24 時間以内に見ていたほかのチャンネル（最大 3 件、新しい順） */
  before: number[]
  /** 初めて「7 日以内に 10 回」に達した記録 */
  hook: number | null
  h100: number | null
  total: number
  last: number
  topV: number
  topN: number
  pkM: number
  pkN: number
  /** 記録の開始時点ですでに見ていた（出会いはもっと前） */
  fromStart: boolean
}

// scope ごとに g が作り直されるので、g を key にする
const cache = new WeakMap<GlobalIndex, Map<number, Profile | null>>()

export function channelProfile(ctx: Ctx, c: number): Profile | null {
  const { ds, d, g } = ctx
  let m = cache.get(g)
  if (!m) cache.set(g, (m = new Map()))
  if (m.has(c)) return m.get(c)!
  const a = g.chRecs[c]
  if (!a || !a.length) {
    m.set(c, null)
    return null
  }
  const i0 = a[0]
  const before: number[] = []
  for (let j = i0 - 1; j >= 0 && before.length < 3; j--) {
    if (!g.inc[j] || ds.c[j] === c) continue
    if (ds.tm[i0] - ds.tm[j] > 24 * 60) break
    before.push(j)
  }
  let hook: number | null = null
  let lo = 0
  for (let k = 0; k < a.length; k++) {
    while (d.DI[a[k]] - d.DI[a[lo]] >= 7) lo++
    if (k - lo + 1 >= 10) {
      hook = a[k]
      break
    }
  }
  const vc = new Map<number, number>()
  const mc = new Map<number, number>()
  for (const i of a) {
    const v = ds.v[i]
    if (v >= 0 && ds.videos[v].title) vc.set(v, (vc.get(v) ?? 0) + 1)
    mc.set(d.MI[i], (mc.get(d.MI[i]) ?? 0) + 1)
  }
  let topV = -1
  let topN = 0
  vc.forEach((n, v) => {
    if (n > topN) [topN, topV] = [n, v]
  })
  let pkM = -1
  let pkN = 0
  mc.forEach((n, mi) => {
    if (n > pkN) [pkN, pkM] = [n, mi]
  })
  const p: Profile = {
    c,
    first: i0,
    before,
    hook,
    h100: a.length >= 100 ? a[99] : null,
    total: a.length,
    last: a[a.length - 1],
    topV,
    topN,
    pkM,
    pkN,
    fromStart: d.DI[i0] - d.minDI <= 1,
  }
  m.set(c, p)
  return p
}
