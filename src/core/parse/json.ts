import type { Kind, ParseResult, RawRecord } from '../types'
import { ParseError } from './errors'

interface JsonItem {
  header?: string
  title?: string
  titleUrl?: string
  subtitles?: { name?: string; url?: string }[]
  /** 広告の記録にだけ付く（例：[{ name: "From Google Ads" }]）。視聴ではないので数えない */
  details?: { name?: string }[]
  time?: string
}

// JSON の title には動詞が付き、位置と書き方は言語で変わる：英語は前、日本語は後ろ
const VERB_RX = [/^(?:Watched|Viewed)\s+/, /\s*を(?:視聴|表示)しました$/, /^(?:已觀看|已查看|觀看了|观看了|已观看)\s*/]
const VID_RX = /[?&]v=([\w-]{11})/

function kindOf(url: string): Kind | null {
  if (url.includes('music.youtube.com/watch')) return 1
  if (url.includes('/watch?v=')) return 0
  if (url.includes('/post/')) return 2
  return null
}

// HTML 版の cleanText と揃える：改行は空白 1 つにまとめ、前後の空白を除く（揃えないと同じチャンネルが別の名前として扱われる）
const clean = (s: string) => s.replace(/\s*\n\s*/g, ' ').trim()

function stripVerb(title: string): string {
  for (const rx of VERB_RX) if (rx.test(title)) return title.replace(rx, '').trim()
  return title.trim()
}

/** tzOffsetMin：「現地時刻 − UTC」の分数を返す。夏時間に対応するため、1 件ごとにその時点のオフセットを使う */
export function parseTakeoutJson(text: string, tzOffsetMin: (utcMs: number) => number): ParseResult {
  let data: unknown
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new ParseError('notTakeout')
  }
  if (!Array.isArray(data) || !data.some((x: JsonItem) => x && typeof x.time === 'string' && typeof x.title === 'string')) {
    throw new ParseError('notTakeout')
  }

  const records: RawRecord[] = []
  let noLink = 0
  let ads = 0
  const failed = { count: 0, samples: [] as string[] }
  for (const it of data as JsonItem[]) {
    if (Array.isArray(it?.details) && it.details.length > 0) {
      ads++
      continue
    }
    const ms = Date.parse(it?.time ?? '')
    if (!Number.isFinite(ms)) {
      failed.count++
      if (failed.samples.length < 3) failed.samples.push(JSON.stringify(it).slice(0, 120))
      continue
    }
    const url = it.titleUrl ?? ''
    const kind = url ? kindOf(url) : null
    if (kind === null) {
      noLink++
      continue
    }
    const t = stripVerb(clean(it.title ?? ''))
    const sub = it.subtitles?.[0]
    const chUrl = sub?.url ?? ''
    records.push({
      tm: Math.floor(ms / 60000) + tzOffsetMin(ms),
      kind: kind === 0 && it.header === 'YouTube Music' ? 1 : kind,
      title: !t || t.startsWith('http') ? null : t,
      videoId: kind === 2 ? null : (VID_RX.exec(url)?.[1] ?? null),
      channelName: chUrl.includes('/channel/') && sub?.name ? clean(sub.name) : null,
      channelId: chUrl.includes('/channel/') ? chUrl.split('/').pop() || null : null,
    })
  }
  records.sort((a, b) => a.tm - b.tm)
  let tzLabel = 'UTC'
  try {
    tzLabel = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    /* 取得できなければ UTC のまま */
  }
  return { records, dateFormat: 'iso', tzLabel, skipped: { noLink, ads }, failed }
}
