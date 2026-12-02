import type { Derived, GlobalIndex } from '../derive'
import type { Dataset } from '../types'

export interface FilterState {
  years: Set<number>
  sel: number[]
  /** 頻道 → 顏色 slot（'--s1'…）。選取時分配、取消時釋放，所以顏色跟著頻道走 */
  slot: Map<number, string>
  filterOnly: boolean
}

export interface Ctx {
  ds: Dataset
  d: Derived
  g: GlobalIndex
  f: FilterState
  /** 篩選後的所有記錄（含社群貼文） */
  A: Int32Array
  /** A 之中的影片＋Music */
  W: Int32Array
}

export const SLOTS = ['--s1', '--s2', '--s3', '--s4', '--s5', '--s6', '--s7', '--s8']

export function selectRecords(ds: Dataset, d: Derived, f: FilterState): { A: Int32Array; W: Int32Array } {
  const only = f.filterOnly && f.sel.length > 0
  const sel = new Set(f.sel)
  const A: number[] = []
  const W: number[] = []
  for (let i = 0; i < ds.tm.length; i++) {
    if (!f.years.has(d.Y[i])) continue
    if (only && !sel.has(ds.c[i])) continue
    A.push(i)
    if (ds.k[i] !== 2) W.push(i)
  }
  return { A: Int32Array.from(A), W: Int32Array.from(W) }
}

export function makeCtx(ds: Dataset, d: Derived, g: GlobalIndex, f: FilterState): Ctx {
  return { ds, d, g, f, ...selectRecords(ds, d, f) }
}

/** 顏色跟著實體、不跟著排名：有選頻道時看選取 slot，否則看全期間前 8 名 */
export function colorOf(c: number, f: FilterState, g: GlobalIndex): string {
  if (f.sel.length) return f.slot.get(c) ?? '--other'
  const k = g.gtop.indexOf(c)
  return k >= 0 ? SLOTS[k] : '--other'
}
