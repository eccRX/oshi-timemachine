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

/** 集計に含めるもの。true = 含める */
export interface Scope {
  /** タイトルに #shorts が付いた動画 */
  shorts: boolean
  /** 全期間の視聴がこの回数未満のチャンネルを除く。0 = 除かない */
  minViews: number
}
/** 画面で選べるしきい値（0 = 除かない） */
export const MIN_VIEWS_CHOICES = [0, 3, 5, 10] as const
/** 画面の初期状態：ショートと、10 回未満しか見ていないチャンネルは除く */
export const DEFAULT_SCOPE: Scope = { shorts: false, minViews: 10 }
const ALL: Scope = { shorts: true, minViews: 0 }

/**
 * 全期間のチャンネル別インデックス。scope で除いた記録は inc = 0 になり、以降のすべての集計から消える。
 * 年や「選んだチャンネルだけ」の絞り込みとは別：こちらは何を視聴として数えるかの定義
 */
export interface GlobalIndex {
  scope: Scope
  /** 記録ごとに 1 = 集計に含める */
  inc: Uint8Array
  /** scope で除いた量（画面で「〜を除外中」と示すため） */
  hidden: { shorts: number; minorChannels: number; minorViews: number }
  chRecs: Int32Array[]
  chTotal: Int32Array
  chFirstYear: Int16Array
  chMainGenre: Uint8Array
  /** 全期間の上位 8 チャンネル —— チャンネル未選択のとき colorOf() がこれで色を割り当てる */
  gtop: number[]
}

const G_SHORTS = GENRES.indexOf('ショート')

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

export function buildGlobalIndex(ds: Dataset, d: Derived, scope: Scope = ALL): GlobalIndex {
  const n = ds.tm.length
  const nch = ds.channels.length
  const inc = new Uint8Array(n)
  let shorts = 0
  for (let i = 0; i < n; i++) {
    if (ds.g[i] === G_SHORTS && !scope.shorts) shorts++
    else inc[i] = 1
  }
  // チャンネルの回数はショートの設定を反映したあとで数える
  const chTotal = new Int32Array(nch)
  for (let i = 0; i < n; i++) if (inc[i] && ds.c[i] >= 0) chTotal[ds.c[i]]++
  let minorChannels = 0
  let minorViews = 0
  if (scope.minViews > 0) {
    for (let c = 0; c < nch; c++) {
      if (chTotal[c] === 0 || chTotal[c] >= scope.minViews) continue
      minorChannels++
      minorViews += chTotal[c]
      chTotal[c] = 0
    }
    // チャンネル不明の記録（削除済み動画など）はチャンネル単位で判断できないので残す
    for (let i = 0; i < n; i++) if (inc[i] && ds.c[i] >= 0 && chTotal[ds.c[i]] === 0) inc[i] = 0
  }
  const chRecs = Array.from(chTotal, (k) => new Int32Array(k))
  const fill = new Int32Array(nch)
  for (let i = 0; i < n; i++) {
    const c = ds.c[i]
    if (inc[i] && c >= 0) chRecs[c][fill[c]++] = i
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
  return { scope, inc, hidden: { shorts, minorChannels, minorViews }, chRecs, chTotal, chFirstYear, chMainGenre, gtop: topK(chTotal, 8) }
}
