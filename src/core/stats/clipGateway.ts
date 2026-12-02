import { mentionsAgency } from '../classify/agency'
import { GENRES } from '../classify/genre'
import type { Dataset } from '../types'
import type { Ctx } from './select'

/** 切り抜きからの沼落ち（推定）：先看了提到某人的切り抜き，之後才第一次看本人的頻道 */
export interface Gateway {
  c: number
  /** 入坑那支切り抜き的記錄 index */
  clipI: number
  clipC: number
  gapDays: number
}

const G_CLIP = GENRES.indexOf('切り抜き')
const MIN_VIEWS = 20
const MAX_GAP_MIN = 180 * 1440
const cache = new WeakMap<Dataset, Gateway[]>()

/** 頻道名稱 → 用來比對標題的別名（「領国つかさ / Tsukasa Ryogoku」→ 兩個）。事務所名稱不算 */
export function aliasesOf(name: string): string[] {
  return name
    .split(/[/／|｜【】[\]()（）]/)
    .map((s) => s.replace(/Ch\.|Channel|チャンネル|\bch\b/gi, '').trim())
    .filter((s) => s.length >= 3 && !/^\d+$/.test(s) && !mentionsAgency(s))
    .map((s) => s.toLowerCase())
}

/** 只依全期間計算一次（不受篩選影響） */
export function clipGateway(ctx: Ctx): Gateway[] {
  const { ds, d, g } = ctx
  const hit = cache.get(ds)
  if (hit) return hit

  // 被 2 個以上頻道共用的別名（團體名、「公式」等）無法辨識是誰，不用
  const all = ds.channels.map((ch) => aliasesOf(ch.name))
  const freq = new Map<string, number>()
  for (const as of all) for (const a of new Set(as)) freq.set(a, (freq.get(a) ?? 0) + 1)

  const cands: { c: number; first: number; aliases: string[] }[] = []
  for (let c = 0; c < ds.channels.length; c++) {
    if (g.chTotal[c] < MIN_VIEWS || g.chMainGenre[c] === G_CLIP) continue
    const aliases = all[c].filter((a) => freq.get(a) === 1)
    if (aliases.length) cands.push({ c, first: g.chRecs[c][0], aliases })
  }

  const found = new Map<number, Gateway>()
  for (let i = 0; i < ds.tm.length; i++) {
    if (ds.k[i] === 2 || ds.g[i] !== G_CLIP) continue
    const v = ds.v[i]
    const title = v >= 0 ? ds.videos[v].title?.toLowerCase() : null
    if (!title) continue
    for (const x of cands) {
      if (found.has(x.c) || ds.c[i] === x.c) continue
      const gap = ds.tm[x.first] - ds.tm[i]
      if (gap <= 0 || gap > MAX_GAP_MIN) continue
      if (x.aliases.some((a) => title.includes(a))) found.set(x.c, { c: x.c, clipI: i, clipC: ds.c[i], gapDays: d.DI[x.first] - d.DI[i] })
    }
  }
  const out = [...found.values()].sort((a, b) => g.chTotal[b.c] - g.chTotal[a.c])
  cache.set(ds, out)
  return out
}
