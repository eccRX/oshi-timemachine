import type { RawRecord } from '../types'

// index の順番は ChannelInfo.agency の一部。事務所を追加するときは末尾に足すこと
export const AGENCIES = [
  'ホロライブ',
  'にじさんじ',
  'ぶいすぽっ！',
  '神椿',
  'すぺしゃりて',
  'ネオポルテ',
  'あおぎり高校',
  '.LIVE',
  '774inc.',
  'のりプロ',
  'Re:AcT',
  'VEE',
] as const

const AGENCY_RX: [number, RegExp][] = [
  [0, /ホロライブ|hololive|holoX|holostars|ホロスターズ/i],
  [1, /にじさんじ|NIJISANJI/i],
  [2, /ぶいすぽ|VSPO/i],
  [3, /神椿|KAMITSUBAKI/i],
  [4, /すぺしゃりて/],
  [5, /ネオポルテ|Neo-?Porte/i],
  [6, /あおぎり高校|Aogiri/i],
  [7, /\.LIVE|どっとライブ/],
  [8, /774inc|ななしいんく/i],
  [9, /のりプロ|Noripro/i],
  [10, /Re:AcT|リアクト/i],
  [11, /\bVEE\b/],
]
const CLIP_CH = /切り抜き|切抜|烤肉|熟肉|翻訳|精華|まとめ/

/** 事務所名を含む文字列（「にじさんじ所属」など）→ 個人を見分ける別名には使えない */
export const mentionsAgency = (s: string) => AGENCY_RX.some(([, rx]) => rx.test(s))

/**
 * チャンネル → 事務所 index。タイトルの一致数（チャンネル名が一致した場合はタイトル総数を加算）÷ タイトル総数 ≥ 30% のときだけ採用する。
 * 切り抜きチャンネルは対象外（タイトルが他人の事務所名だらけのため）。該当しないチャンネルは Map に入らない
 */
export function classifyAgencies(records: RawRecord[], channelKey: (r: RawRecord) => string): Map<string, number> {
  const titles = new Map<string, { name: string; ts: string[] }>()
  for (const r of records) {
    if (!r.title || (!r.channelName && !r.channelId)) continue
    const k = channelKey(r)
    let e = titles.get(k)
    if (!e) titles.set(k, (e = { name: r.channelName ?? '', ts: [] }))
    // records は時刻順なので、最後に見た名前（改名後）で判定する
    else if (r.channelName) e.name = r.channelName
    e.ts.push(r.title)
  }
  const out = new Map<string, number>()
  titles.forEach(({ name, ts }, k) => {
    if (CLIP_CH.test(name)) return
    let best = -1
    let bv = 0
    for (const [a, rx] of AGENCY_RX) {
      let n = rx.test(name) ? ts.length : 0
      for (const t of ts) if (rx.test(t)) n++
      if (n > bv) [best, bv] = [a, n]
    }
    if (best >= 0 && bv / ts.length >= 0.3) out.set(k, best)
  })
  return out
}
