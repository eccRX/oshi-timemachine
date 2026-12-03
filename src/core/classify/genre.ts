import type { RawRecord } from '../types'

// index の順番は Dataset.g の一部（typed array に保存している）。勝手に並べ替えないこと
export const GENRES = [
  '音楽',
  '配信・実況',
  '切り抜き',
  'ASMR',
  'ショート',
  'ライブカメラ',
  '予告・アニメ',
  '削除済み動画',
  'その他',
] as const
export type Genre = (typeof GENRES)[number]
const G = (name: Genre) => GENRES.indexOf(name)

// 旧サイトの build_data.py の RULES を移植。個人向けの調整（神椿専用）と事務所名（事務所 ≠ ジャンル）は除いた。上から順に照合し、先に一致したものを採用
const RULES: [number, RegExp][] = [
  [G('ライブカメラ'), /ライブカメラ|LIVE ?CAMERA|live ?cam/i],
  // Takeout はショートかどうかを記録しない（URL も通常の watch?v=）。タイトルのタグでしか判別できない
  [G('ショート'), /[#＃]shorts?\b/i],
  [G('ASMR'), /ASMR|KU100|耳かき|囁き|シチュエーションボイス|男性向け/i],
  [G('切り抜き'), /切り抜き|切抜|熟肉|烤肉|翻譯|翻訳|精華|中文|まとめ|字幕/i],
  [
    G('音楽'),
    /歌ってみた|歌って踊ってみた|cover|\bMV\b|Music Video|Official|歌枠|オリジナル曲|踊ってみた|Lyric|feat\.|LIVE映像|Live Video|Full ver|歌唱|主題歌|\bOP\b|\bED\b| ver\.|重音テト|初音ミク/i,
  ],
  [G('予告・アニメ'), /預告|Trailer|PV|予告|ティザー|Teaser|アニメ|anime/i],
  [G('配信・実況'), /雑談|配信|同時視聴|実況|初見|#\s?\d+|Watchalong|【\s*LIVE|ゲーム|ネタバレ|やる|プレイ|vtuber/i],
]
const CLIP_CH = /切り抜き|切抜|烤肉|熟肉|翻訳|精華/

function genreOf(r: RawRecord): number {
  if (r.kind === 1) return G('音楽')
  if (!r.title) return G('削除済み動画')
  for (const [g, rx] of RULES) if (rx.test(r.title)) return g
  const ch = r.channelName ?? ''
  if (ch.endsWith(' - Topic')) return G('音楽')
  if (CLIP_CH.test(ch)) return G('切り抜き')
  if (r.title.includes('【') || r.title.includes('〖')) return G('配信・実況')
  return G('その他')
}

const keyOf = (r: RawRecord) => r.channelId ?? r.channelName ?? ''

/** タイトルのキーワードからジャンルを推定する。「その他」はチャンネル内で最も多いジャンルで補う */
export function classifyGenres(records: RawRecord[]): Uint8Array {
  const out = new Uint8Array(records.length)
  const perCh = new Map<string, number[]>()
  records.forEach((r, i) => {
    out[i] = genreOf(r)
    if (!r.channelName && !r.channelId) return
    const k = keyOf(r)
    let c = perCh.get(k)
    if (!c) perCh.set(k, (c = new Array(GENRES.length).fill(0)))
    c[out[i]]++
  })
  const skip = new Set([G('その他'), G('削除済み動画')])
  const notCand = new Set([...skip, G('ショート'), G('ライブカメラ')])
  records.forEach((r, i) => {
    if (out[i] !== G('その他') || (!r.channelName && !r.channelId)) return
    const c = perCh.get(keyOf(r))!
    const total = c.reduce((a, b) => a + b, 0)
    const known = c.reduce((a, b, g) => a + (skip.has(g) ? 0 : b), 0)
    if (known < 3) return
    let best = -1
    c.forEach((n, g) => {
      if (!notCand.has(g) && n > 0 && (best < 0 || n > c[best])) best = g
    })
    if (best >= 0 && c[best] / total >= 0.4) out[i] = best
  })
  return out
}
