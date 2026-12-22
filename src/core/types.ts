// プロジェクト全体で共有するデータの取り決め。worker とメインスレッドの両方がこの定義に依存する。
// 0 動画 / 1 YouTube Music / 2 コミュニティ投稿（2 は解析までで、Dataset には入れない）
export type Kind = 0 | 1 | 2
export type DateFormatId = 'ja' | 'en' | 'zh-TW' | 'iso'

/** 解析後の 1 件の記録。tm = 現地時刻を UTC とみなしたときの、1970-01-01 からの分数 */
export interface RawRecord {
  tm: number
  kind: Kind
  title: string | null
  videoId: string | null
  channelName: string | null
  channelId: string | null
}

export interface ParseResult {
  records: RawRecord[]
  dateFormat: DateFormatId
  tzLabel: string
  /**
   * 想定内のスキップ。noLink：リンクのない項目（削除済みの投稿、ショート動画作成ツールなど）。
   * ads：広告の記録（JSON は details 付き、HTML は caption に Details の段があるもの）
   */
  skipped: { noLink: number; ads?: number }
  /** 想定外の失敗（日付を解析できないなど）。samples は画面に出すだけで、どこにも送らない */
  failed: { count: number; samples: string[] }
}

export interface ChannelInfo {
  name: string
  id: string
  /** AGENCIES の index。-1 = 個人勢・その他 */
  agency: number
}

export interface VideoInfo {
  id: string
  title: string | null
  /** LANGS の index。-1 = 不明（削除済み） */
  lang: number
}

export interface DatasetMeta {
  source: 'html' | 'json'
  fileName: string
  dateFormat: DateFormatId
  tzLabel: string
  /** posts：コミュニティ投稿。ads：広告の記録。どちらも集計しないので件数だけ残す */
  skipped: { noLink: number; posts: number; ads: number }
  failed: { count: number; samples: string[] }
}

/** 記録の並列配列（tm の昇順）。v / c がないときは -1。g は GENRES の index */
export interface Dataset {
  tm: Int32Array
  v: Int32Array
  c: Int32Array
  k: Uint8Array
  g: Uint8Array
  channels: ChannelInfo[]
  videos: VideoInfo[]
  meta: DatasetMeta
}
