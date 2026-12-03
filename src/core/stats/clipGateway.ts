import { mentionsAgency } from '../classify/agency'
import { GENRES } from '../classify/genre'
import type { GlobalIndex } from '../derive'
import type { Ctx } from './select'

/** 切り抜きからの沼落ち（推定）：ある人に触れた切り抜きを先に見て、そのあと初めて本人のチャンネルを見たもの */
export interface Gateway {
  c: number
  /** きっかけになった切り抜きの記録 index */
  clipI: number
  clipC: number
  gapDays: number
}

const G_CLIP = GENRES.indexOf('切り抜き')
const MIN_VIEWS = 20
const MAX_GAP_MIN = 180 * 1440
// scope ごとに g が作り直されるので、g を key にする
const cache = new WeakMap<GlobalIndex, Gateway[]>()

/** チャンネル名 → タイトル照合に使う別名（「領国つかさ / Tsukasa Ryogoku」→ 2 つ）。事務所名は含めない */
export function aliasesOf(name: string): string[] {
  return name
    .split(/[/／|｜【】[\]()（）]/)
    .map((s) => s.replace(/Ch\.|Channel|チャンネル|\bch\b/gi, '').trim())
    .filter((s) => s.length >= 3 && !/^\d+$/.test(s) && !mentionsAgency(s))
    .map((s) => s.toLowerCase())
}

/** 全期間で 1 回だけ計算する（年やチャンネルの絞り込みの影響は受けず、scope だけに従う） */
export function clipGateway(ctx: Ctx): Gateway[] {
  const { ds, d, g } = ctx
  const hit = cache.get(g)
  if (hit) return hit

  // 2 つ以上のチャンネルで共有される別名（グループ名、「公式」など）は誰のことか判別できないので使わない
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
    if (!g.inc[i] || ds.g[i] !== G_CLIP) continue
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
  cache.set(g, out)
  return out
}
