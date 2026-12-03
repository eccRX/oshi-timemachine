import { AGENCIES } from '../classify/agency'
import { GENRES } from '../classify/genre'
import type { Ctx } from './select'

export interface ExplorerRow {
  c: number
  /** 年 → 回数 */
  y: Record<number, number>
  n: number
  /** 選んだ期間内の最初／最後の記録の index */
  f: number
  l: number
}

export type ExplorerSort = 'c' | 'aff' | 'cat' | 'f' | 'l' | 'n' | `y${number}`

/**
 * チャンネル図鑑：選んだ年に 3 回以上見たチャンネル。
 * agency / genre は <select> の値（'' = すべて、agency '-1' = 個人勢・その他）
 */
export function explorerRows(ctx: Ctx, q: string, agency: string, genre: string, sort: ExplorerSort | string, dir: 1 | -1): ExplorerRow[] {
  const { ds, d, g, f } = ctx
  const ql = q.trim().toLowerCase()
  const rows: ExplorerRow[] = []
  for (let c = 0; c < ds.channels.length; c++) {
    const a = g.chRecs[c]
    if (a.length < 3) continue
    const ch = ds.channels[c]
    if (ql && !ch.name.toLowerCase().includes(ql)) continue
    if (agency !== '' && String(ch.agency) !== agency) continue
    if (genre !== '' && String(g.chMainGenre[c]) !== genre) continue
    const y: Record<number, number> = {}
    let n = 0
    let fi = -1
    let li = -1
    for (const i of a) {
      if (!f.years.has(d.Y[i])) continue
      y[d.Y[i]] = (y[d.Y[i]] ?? 0) + 1
      n++
      if (fi < 0) fi = i
      li = i
    }
    if (n >= 3) rows.push({ c, y, n, f: fi, l: li })
  }
  const val = (r: ExplorerRow): string | number =>
    sort === 'c'
      ? ds.channels[r.c].name
      : sort === 'aff'
        ? ds.channels[r.c].agency < 0
          ? '個人勢・その他'
          : AGENCIES[ds.channels[r.c].agency]
        : sort === 'cat'
          ? GENRES[g.chMainGenre[r.c]]
          : sort === 'f'
            ? ds.tm[r.f]
            : sort === 'l'
              ? ds.tm[r.l]
              : sort.startsWith('y')
                ? (r.y[+sort.slice(1)] ?? 0)
                : r.n
  rows.sort((a, b) => {
    const x = val(a)
    const z = val(b)
    return (x > z ? 1 : x < z ? -1 : 0) * dir || a.c - b.c
  })
  return rows
}

/** 図鑑の行のスパークライン用：選んだ年の月ごとの回数 */
export function channelMonthly(ctx: Ctx, c: number): Map<number, number> {
  const { d, g, f } = ctx
  const m = new Map<number, number>()
  for (const i of g.chRecs[c] ?? []) if (f.years.has(d.Y[i])) m.set(d.MI[i], (m.get(d.MI[i]) ?? 0) + 1)
  return m
}
