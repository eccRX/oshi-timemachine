import { GENRES } from '../classify/genre'
import { topK } from '../derive'
import type { Counts } from './counts'
import type { Ctx } from './select'

export interface Session {
  /** 開始／終了の記録の index（ds の index） */
  a: number
  b: number
  n: number
  dur: number
  top: [number, number] | null
}

export interface FunFacts {
  streak: { n: number; from: number; to: number }
  busiest: { d: number; n: number; top: [number, number][] }
  /** 繰り返し再生した回数の上位 10 本（タイトルが残っているものだけ） */
  rewatch: number[]
  dayRep: { n: number; d: number; v: number } | null
  peaks: number[]
  commute: boolean
  night: number
  /** 深夜（1〜4 時台）のうち最も遅い記録。なければ -1 */
  latest: number
  session: Session | null
  sessions: number
  livecam: number
  lcTop: [string, number][]
  removed: number
  shorts: number
  first: number
}

const G_LIVECAM = GENRES.indexOf('ライブカメラ')
const G_SHORTS = GENRES.indexOf('ショート')
const SESSION_GAP = 30

/** 1 日のうちの 2 つの山：1 位と、そこから 4 時間以上離れた次点 */
export function peaks(hours: number[]): number[] {
  const idx = [...hours.keys()].sort((a, b) => hours[b] - hours[a])
  const p = [idx[0]]
  for (const i of idx) {
    if (p.length >= 2) break
    if (p.every((j) => Math.min(Math.abs(i - j), 24 - Math.abs(i - j)) >= 4)) p.push(i)
  }
  return p.sort((a, b) => a - b)
}

export function computeFunFacts(ctx: Ctx, b: Counts, hours: number[]): FunFacts {
  const { ds, d, W } = ctx
  const nv = ds.videos.length

  const days = [...b.dayMap.keys()].sort((x, y) => x - y)
  let best = 1
  let cur = 1
  let bs = days[0]
  let be = days[0]
  let s0 = days[0]
  for (let k = 1; k < days.length; k++) {
    if (days[k] - days[k - 1] === 1) cur++
    else {
      cur = 1
      s0 = days[k]
    }
    if (cur > best) [best, bs, be] = [cur, s0, days[k]]
  }

  let bd = days[0]
  b.dayMap.forEach((n, day) => {
    if (n > b.dayMap.get(bd)! || (n === b.dayMap.get(bd)! && day < bd)) bd = day
  })
  const bdc = new Map<number, number>()
  const dayRep = new Map<number, number>()
  let night = 0
  let latest = -1
  let removed = 0
  let shorts = 0
  let livecam = 0
  const lcT = new Map<string, number>()
  for (const i of W) {
    const v = ds.v[i]
    const c = ds.c[i]
    const day = d.DI[i]
    if (day === bd && c >= 0) bdc.set(c, (bdc.get(c) ?? 0) + 1)
    if (v >= 0) {
      if (!ds.videos[v].title) removed++
      const key = day * nv + v
      dayRep.set(key, (dayRep.get(key) ?? 0) + 1)
    }
    const h = d.HR[i]
    if (h >= 1 && h < 5) {
      night++
      if (latest < 0 || ds.tm[i] - d.DI[i] * 1440 > ds.tm[latest] - d.DI[latest] * 1440) latest = i
    }
    if (ds.g[i] === G_SHORTS) shorts++
    if (ds.g[i] === G_LIVECAM) {
      livecam++
      const t = ((v >= 0 && ds.videos[v].title) || '')
        .replace(/「?LIVE ?CAMERA ?」?|ライブカメラ|\s*（.*?）/gi, '')
        .trim()
      if (t) lcT.set(t, (lcT.get(t) ?? 0) + 1)
    }
  }

  let dr: FunFacts['dayRep'] = null
  dayRep.forEach((n, k) => {
    if (n > 1 && (!dr || n > dr.n)) dr = { n, d: Math.floor(k / nv), v: k % nv }
  })

  let sb: Session | null = null
  let sessions = 0
  let a = 0
  const finish = (bi: number) => {
    sessions++
    const dur = ds.tm[W[bi]] - ds.tm[W[a]]
    // 2 本以上つながったものだけを連続視聴とみなす（1 本だけだと「0時間0分」になる）
    if (bi > a && (!sb || dur > sb.dur)) sb = { a: W[a], b: W[bi], n: bi - a + 1, dur, top: null }
  }
  for (let k = 1; k < W.length; k++) {
    if (ds.tm[W[k]] - ds.tm[W[k - 1]] > SESSION_GAP) {
      finish(k - 1)
      a = k
    }
  }
  if (W.length) finish(W.length - 1)
  const s = sb as Session | null
  if (s) {
    const m = new Map<number, number>()
    for (let k = 0; k < W.length; k++) {
      const i = W[k]
      if (i < s.a || i > s.b) continue
      const c = ds.c[i]
      if (c >= 0) m.set(c, (m.get(c) ?? 0) + 1)
    }
    s.top = [...m].sort((x, y) => y[1] - x[1])[0] ?? null
  }

  const pk = peaks(hours)
  return {
    streak: { n: days.length ? best : 0, from: bs, to: be },
    busiest: { d: bd, n: b.dayMap.get(bd) ?? 0, top: [...bdc].sort((x, y) => y[1] - x[1]).slice(0, 2) },
    rewatch: topK(b.vc, 40)
      .filter((v) => b.vc[v] >= 2 && ds.videos[v].title)
      .slice(0, 10),
    dayRep: dr,
    peaks: pk,
    commute: pk.some((x) => x >= 7 && x <= 9) && pk.some((x) => x >= 17 && x <= 19),
    night,
    latest,
    session: s,
    sessions,
    livecam,
    lcTop: [...lcT].sort((x, y) => y[1] - x[1]).slice(0, 2),
    removed,
    shorts,
    first: W[0],
  }
}
