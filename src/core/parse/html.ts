import type { DateFormatId, Kind, ParseResult, RawRecord } from '../types'
import { detectDateFormat, parseLocalDate } from './dates'
import { ParseError } from './errors'

// DOMParser は使わない：worker では使えず、54MB の DOM を作ると数百 MB のメモリを消費する。
// 動詞（Watched／を視聴しました…は言語設定で変わる）は見ず、リンクの構造だけで種類を判定する。

const HEADER_RX = /mdl-typography--title">([\s\S]*?)<br>/
const BODY_RX = /mdl-typography--body-1">([\s\S]*?)<\/div>/
const CAPTION_RX = /mdl-typography--caption">([\s\S]*?)<\/div>/
// caption は「<b>見出し</b><br>&emsp;値」の段の並び。普通の視聴は「サービス」「記録されている理由」の 2 段だけで、
// 広告の記録には「Details: From Google Ads」の段が加わる（JSON の details に当たる）。見出しの文言は言語で変わるので段の数で判定する
const isAd = (cell: string) => (CAPTION_RX.exec(cell)?.[1].split('<b>').length ?? 0) - 1 > 2
const LINK_RX = /<a href="([^"]*)">([\s\S]*?)<\/a>/g
const VID_RX = /[?&]v=([\w-]{11})/

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', emsp: ' ' }

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m
    }
    return NAMED[e.toLowerCase()] ?? m
  })
}

const stripTags = (s: string) => decodeEntities(s.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '')).trim()
const cleanText = (s: string) => decodeEntities(s).replace(/\s*\n\s*/g, ' ').trim()

function kindOf(href: string): Kind | null {
  if (href.includes('music.youtube.com/watch')) return 1
  if (href.includes('/watch?v=')) return 0
  if (href.includes('/post/')) return 2
  return null
}

export function parseTakeoutHtml(text: string, onProgress?: (ratio: number) => void): ParseResult {
  const cells = text.split('<div class="outer-cell')
  if (cells.length <= 1) throw new ParseError('notTakeout')
  cells.shift()

  const bodies = cells.map((c) => BODY_RX.exec(c)?.[1] ?? '')
  // 日付の照合だけは実体参照を解いてから（&#8239;PM や &nbsp;PM の書き方もありうる）。
  // リンク部分は生のまま扱う（二重に解くと「&amp;amp;」が「<」系の文字に化ける）
  const dateText = (b: string) => (b.includes('&') ? decodeEntities(b) : b)
  let fmt: DateFormatId | null = null
  for (let i = 0; i < Math.min(bodies.length, 200) && !fmt; i++) fmt = detectDateFormat(dateText(bodies[i]))
  if (!fmt) {
    const samples = bodies.slice(0, 3).map((b) => stripTags(b).slice(-80))
    throw new ParseError('unknownDateFormat', samples)
  }

  const records: RawRecord[] = []
  const tzCount = new Map<string, number>()
  let noLink = 0
  let ads = 0
  const failed = { count: 0, samples: [] as string[] }

  for (let i = 0; i < cells.length; i++) {
    if (onProgress && i % 2000 === 0) onProgress(i / cells.length)
    if (isAd(cells[i])) {
      ads++
      continue
    }
    const body = bodies[i]
    const date = parseLocalDate(dateText(body), fmt)
    if (!date) {
      failed.count++
      if (failed.samples.length < 3) failed.samples.push(stripTags(body).slice(0, 120))
      continue
    }
    const links = [...body.matchAll(LINK_RX)]
    const kind = links.length ? kindOf(links[0][1]) : null
    if (kind === null) {
      noLink++
      continue
    }
    const [, href, rawTitle] = links[0]
    const t = cleanText(rawTitle)
    let channelName: string | null = null
    let channelId: string | null = null
    if (links[1] && links[1][1].includes('/channel/')) {
      channelId = links[1][1].split('/').pop() || null
      channelName = cleanText(links[1][2])
    }
    // header（YouTube / YouTube Music）は補助的に使うだけで、主にリンクのドメインで判定する
    const header = HEADER_RX.exec(cells[i])?.[1] ?? ''
    records.push({
      tm: date.tm,
      kind: kind === 0 && header === 'YouTube Music' ? 1 : kind,
      title: t.startsWith('http') ? null : t,
      videoId: kind === 2 ? null : (VID_RX.exec(href)?.[1] ?? null),
      channelName,
      channelId,
    })
    tzCount.set(date.tz, (tzCount.get(date.tz) ?? 0) + 1)
  }
  onProgress?.(1)

  records.sort((a, b) => a.tm - b.tm)
  let tzLabel = ''
  let best = 0
  tzCount.forEach((n, tz) => {
    if (n > best) [best, tzLabel] = [n, tz]
  })
  return { records, dateFormat: fmt, tzLabel, skipped: { noLink, ads }, failed }
}
