import type { Derived, GlobalIndex } from '../derive'
import type { Dataset } from '../types'

export interface FilterState {
  years: Set<number>
  sel: number[]
  /** チャンネル → 色の slot（'--s1'…）。選択時に割り当て、解除時に返すので、色はチャンネルについて回る */
  slot: Map<number, string>
  filterOnly: boolean
}

export interface Ctx {
  ds: Dataset
  d: Derived
  g: GlobalIndex
  f: FilterState
  /** 絞り込み後のすべての記録（コミュニティ投稿を含む） */
  A: Int32Array
  /** A のうち動画＋Music */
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

/** 色は対象に固定し、順位には連動させない：チャンネルを選んでいれば選択時の slot、そうでなければ全期間の上位 8 件で決める */
export function colorOf(c: number, f: FilterState, g: GlobalIndex): string {
  if (f.sel.length) return f.slot.get(c) ?? '--other'
  const k = g.gtop.indexOf(c)
  return k >= 0 ? SLOTS[k] : '--other'
}
