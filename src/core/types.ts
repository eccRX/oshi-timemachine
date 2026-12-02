// 全專案共用的資料契約。worker 與主執行緒都依賴這份定義。
export type Kind = 0 | 1 | 2 // 0 動画 / 1 YouTube Music / 2 コミュニティ投稿
export type DateFormatId = 'ja' | 'en' | 'zh-TW' | 'iso'

/** 解析後的單筆記錄。tm = 把當地時間當成 UTC 時，距 1970-01-01 的分鐘數 */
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
  /** 預期內的略過（沒有連結的項目：已失效的貼文、Shorts 作成ツール等） */
  skipped: { noLink: number }
  /** 非預期的失敗（日期解析不了等），samples 只顯示在畫面上，不送出 */
  failed: { count: number; samples: string[] }
}

export interface ChannelInfo {
  name: string
  id: string
  /** AGENCIES 的 index，-1 = 個人勢・その他 */
  agency: number
}

export interface VideoInfo {
  id: string
  title: string | null
  /** LANGS 的 index，-1 = 不明（削除済み） */
  lang: number
}

export interface DatasetMeta {
  source: 'html' | 'json'
  fileName: string
  dateFormat: DateFormatId
  tzLabel: string
  skipped: { noLink: number }
  failed: { count: number; samples: string[] }
}

/** 記錄的平行陣列（依 tm 升冪）。v / c 沒有時為 -1；g 是 GENRES 的 index */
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
