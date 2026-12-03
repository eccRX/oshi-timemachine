import { GENRES } from './classify/genre'
import type { Dataset } from './types'

/** tm から求めるカレンダー項目。MI = 年*12+月（0 始まり）、DI = 1970-01-01 からの日数、WD 0 = 月曜 */
export interface Derived {
  Y: Int16Array
  MI: Int32Array
  DI: Int32Array
  HR: Uint8Array
  WD: Uint8Array
  years: number[]
  minDI: number
  maxDI: number
}

/** 全期間のチャンネル別インデックス（動画＋Music のみ。コミュニティ投稿は含まない） */
export interface GlobalIndex {
  chRecs: Int32Array[]
  chTotal: Int32Array
  chFirstYear: Int16Array
  chMainGenre: Uint8Array
  /** 全期間の上位 8 チャンネル —— チャンネル未選択のとき colorOf() がこれで色を割り当てる */
  gtop: number[]
}

export const isWatch = (ds: Dataset, i: number) => ds.k[i] !== 2

export function derive(ds: Dataset): Derived {
  const n = ds.tm.length
  const Y = new Int16Array(n)
  const MI = new Int32Array(n)
  const DI = new Int32Array(n)
  const HR = new Uint8Array(n)
  const WD = new Uint8Array(n)
  let lastDay = NaN
  let y = 0
  let m = 0
  for (let i = 0; i < n; i++) {
    const t = ds.tm[i]
    const day = Math.floor(t / 1440)
    if (day !== lastDay) {
      const dt = new Date(day * 86400000)
      y = dt.getUTCFullYear()
      m = dt.getUTCMonth()
      lastDay = day
    }
    Y[i] = y
    MI[i] = y * 12 + m
    DI[i] = day
    HR[i] = Math.floor((t - day * 1440) / 60)
    WD[i] = (((day + 3) % 7) + 7) % 7 // 1970-01-01 は木曜日
  }
  return { Y, MI, DI, HR, WD, years: [...new Set(Y)].sort((a, b) => a - b), minDI: n ? DI[0] : 0, maxDI: n ? DI[n - 1] : 0 }
}

export function topK(arr: ArrayLike<number>, k: number): number[] {
  const idx: number[] = []
  for (let i = 0; i < arr.length; i++) if (arr[i] > 0) idx.push(i)
  idx.sort((a, b) => arr[b] - arr[a] || a - b)
  return idx.slice(0, k)
}

export function buildGlobalIndex(ds: Dataset, d: Derived): GlobalIndex {
  const nch = ds.channels.length
  const chTotal = new Int32Array(nch)
  for (let i = 0; i < ds.tm.length; i++) if (isWatch(ds, i) && ds.c[i] >= 0) chTotal[ds.c[i]]++
  const chRecs = Array.from(chTotal, (n) => new Int32Array(n))
  const fill = new Int32Array(nch)
  for (let i = 0; i < ds.tm.length; i++) {
    const c = ds.c[i]
    if (isWatch(ds, i) && c >= 0) chRecs[c][fill[c]++] = i
  }
  const chFirstYear = new Int16Array(nch)
  const chMainGenre = new Uint8Array(nch).fill(GENRES.indexOf('その他'))
  const gc = new Int32Array(GENRES.length)
  chRecs.forEach((a, c) => {
    if (!a.length) return
    chFirstYear[c] = d.Y[a[0]]
    gc.fill(0)
    for (const i of a) gc[ds.g[i]]++
    let b = 0
    for (let g = 1; g < gc.length; g++) if (gc[g] > gc[b]) b = g
    chMainGenre[c] = b
  })
  return { chRecs, chTotal, chFirstYear, chMainGenre, gtop: topK(chTotal, 8) }
}
