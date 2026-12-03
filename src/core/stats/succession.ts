import type { Ctx } from './select'

/** 推しの在位期間。from / to は期間の index：quarter = 年*4+四半期（0 始まり）、month = MI */
export interface Reign {
  from: number
  to: number
  c: number
  n: number
  /** 在位期間中のこのチャンネルの回数 ÷ その期間の総回数 */
  share: number
}

const MIN_TOTAL = 10

/** 期間ごとの 1 位：各期間の 1 位を求め、隣り合う期間が同じチャンネルなら 1 つの在位期間にまとめる */
export function succession(ctx: Ctx, unit: 'quarter' | 'month'): Reign[] {
  const { ds, d, W } = ctx
  const per = new Map<number, { tot: number; ch: Map<number, number> }>()
  for (const i of W) {
    const p = unit === 'month' ? d.MI[i] : d.Y[i] * 4 + Math.floor((d.MI[i] % 12) / 3)
    let e = per.get(p)
    if (!e) per.set(p, (e = { tot: 0, ch: new Map() }))
    e.tot++
    const c = ds.c[i]
    if (c >= 0) e.ch.set(c, (e.ch.get(c) ?? 0) + 1)
  }
  const out: (Reign & { tot: number })[] = []
  for (const p of [...per.keys()].sort((a, b) => a - b)) {
    const e = per.get(p)!
    if (e.tot < MIN_TOTAL) continue
    let bc = -1
    let bn = 0
    e.ch.forEach((n, c) => {
      if (n > bn || (n === bn && c < bc)) [bn, bc] = [n, c]
    })
    if (bc < 0) continue
    const last = out[out.length - 1]
    if (last && last.c === bc && last.to === p - 1) {
      last.to = p
      last.n += bn
      last.tot += e.tot
    } else out.push({ from: p, to: p, c: bc, n: bn, tot: e.tot, share: 0 })
  }
  return out.map(({ tot, ...r }) => ({ ...r, share: r.n / tot }))
}
