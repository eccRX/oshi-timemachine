import { classifyAgencies } from './classify/agency'
import { classifyGenres } from './classify/genre'
import { titleLang } from './classify/lang'
import type { ChannelInfo, Dataset, ParseResult, RawRecord, VideoInfo } from './types'

// YouTube のタイトル上限は 100 文字。これより短く切ると、切り抜き判定で末尾の名前を取りこぼす
const MAX_TITLE = 100
const channelKey = (r: RawRecord) => r.channelId ?? r.channelName ?? ''

/** ParseResult → コンパクトな並列配列。records は tm の昇順に並んでいること */
export function buildDataset(r: ParseResult, source: 'html' | 'json', fileName: string): Dataset {
  // コミュニティ投稿は動画の視聴ではないので集計から外す（件数だけ meta に残す）
  const recs = r.records.filter((x) => x.kind !== 2)
  const n = recs.length
  const tm = new Int32Array(n)
  const v = new Int32Array(n).fill(-1)
  const c = new Int32Array(n).fill(-1)
  const k = new Uint8Array(n)
  const g = classifyGenres(recs)
  const agencies = classifyAgencies(recs, channelKey)

  const chIdx = new Map<string, number>()
  const channels: ChannelInfo[] = []
  const vIdx = new Map<string, number>()
  const videos: VideoInfo[] = []

  for (let i = 0; i < n; i++) {
    const x = recs[i]
    tm[i] = x.tm
    k[i] = x.kind
    if (x.channelName || x.channelId) {
      const key = channelKey(x)
      let ci = chIdx.get(key)
      if (ci === undefined) {
        chIdx.set(key, (ci = channels.length))
        channels.push({ name: '', id: x.channelId ?? '', agency: agencies.get(key) ?? -1 })
      }
      // 昇順に処理するので、最後に書き込んだものが最新の名前になる（チャンネルが改名していれば新しい名前を表示）
      if (x.channelName) channels[ci].name = x.channelName
      c[i] = ci
    }
    if (x.videoId) {
      let vi = vIdx.get(x.videoId)
      if (vi === undefined) {
        vIdx.set(x.videoId, (vi = videos.length))
        videos.push({ id: x.videoId, title: null, lang: -1 })
      }
      if (x.title) {
        videos[vi].title = x.title.length > MAX_TITLE ? x.title.slice(0, MAX_TITLE) + '…' : x.title
        videos[vi].lang = titleLang(x.title)
      }
      v[i] = vi
    }
  }
  for (const ch of channels) if (!ch.name) ch.name = ch.id || '（不明）'

  return {
    tm,
    v,
    c,
    k,
    g,
    channels,
    videos,
    meta: {
      source,
      fileName,
      dateFormat: r.dateFormat,
      tzLabel: r.tzLabel,
      skipped: { noLink: r.skipped.noLink, posts: r.records.length - n, ads: r.skipped.ads ?? 0 },
      failed: r.failed,
    },
  }
}
