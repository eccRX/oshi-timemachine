import type { Kind } from '../types'
import type { Ctx } from './select'

export interface DayItem {
  i: number
  tm: number
  kind: Kind
  v: number
  c: number
}

function lowerBound(a: Int32Array, x: number): number {
  let lo = 0
  let hi = a.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (a[mid] < x) lo = mid + 1
    else hi = mid
  }
  return lo
}

/** 前年の同じ月日（2/29 → 2/28） */
function sameDayLastYear(di: number): number {
  const d = new Date(di * 86400000)
  const y = d.getUTCFullYear() - 1
  const m = d.getUTCMonth()
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  return Math.round(Date.UTC(y, m, Math.min(d.getUTCDate(), last)) / 86400000)
}

/**
 * この日の視聴：その日の記録（scope で除いたものは出さない）。
 * 年の絞り込みは無視する（「1年前の今日」が選んでいない年になることがある）が、「選んだチャンネルだけ」には従う
 */
export function dayView(ctx: Ctx, di: number): { di: number; items: DayItem[]; yearAgo: number | null } {
  const { ds, d, f, g } = ctx
  const only = f.filterOnly && f.sel.length > 0
  const sel = new Set(f.sel)
  const pick = (day: number) => {
    const out: DayItem[] = []
    for (let i = lowerBound(d.DI, day); i < d.DI.length && d.DI[i] === day; i++) {
      if (!g.inc[i] || (only && !sel.has(ds.c[i]))) continue
      out.push({ i, tm: ds.tm[i], kind: ds.k[i] as Kind, v: ds.v[i], c: ds.c[i] })
    }
    return out
  }
  const prev = sameDayLastYear(di)
  return { di, items: pick(di), yearAgo: pick(prev).length ? prev : null }
}
