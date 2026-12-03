import { UNITS, type Unit } from '../classify/units'
import type { Dataset } from '../types'

/** 全員を見ているグループ。chs は units の ID 順のチャンネル index */
export interface WatchedUnit {
  name: string
  chs: number[]
  views: number
}

const cache = new WeakMap<Dataset, WatchedUnit[]>()

/**
 * 所属チャンネルを 1 回以上ずつ全部見ているグループ（2 チャンネル以上）。視聴回数の多い順。
 * 「見た」の判定は集計の対象（scope）を無視した生の記録で行う：ショートや見た回数が少ないチャンネルを除く設定で、
 * 推しのグループが選べなくなるのを避けるため
 */
export function watchedUnits(ds: Dataset, units: Unit[] = UNITS): WatchedUnit[] {
  if (units === UNITS) {
    const hit = cache.get(ds)
    if (hit) return hit
  }
  const raw = new Int32Array(ds.channels.length)
  for (let i = 0; i < ds.c.length; i++) if (ds.c[i] >= 0) raw[ds.c[i]]++
  const byId = new Map(ds.channels.map((ch, c) => [ch.id, c]))
  const out: WatchedUnit[] = []
  for (const u of units) {
    if (u.ids.length < 2) continue
    const chs = u.ids.map((id) => byId.get(id) ?? -1)
    if (chs.some((c) => c < 0 || raw[c] === 0)) continue
    out.push({ name: u.name, chs, views: chs.reduce((n, c) => n + raw[c], 0) })
  }
  out.sort((a, b) => b.views - a.views)
  if (units === UNITS) cache.set(ds, out)
  return out
}

/** 選択がちょうど 1 つのグループの全員なら、そのグループ名 */
export function unitFor(sel: number[], units: WatchedUnit[]): string | undefined {
  const s = new Set(sel)
  return units.find((u) => u.chs.length === s.size && u.chs.every((c) => s.has(c)))?.name
}
