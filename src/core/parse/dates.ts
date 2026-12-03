import type { DateFormatId } from '../types'

// Takeout HTML の日付形式はアカウントの言語設定で変わる。空白は通常の空白、U+00A0、U+202F（新しい英語版の書き出し）のいずれか
const S = String.raw`[\s` + String.fromCharCode(0x00a0, 0x202f) + ']'
const TZ = String.raw`([A-Za-z][\w+:\-]*)`
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const RX: Record<Exclude<DateFormatId, 'iso'>, RegExp> = {
  'zh-TW': new RegExp(
    String.raw`(\d{4})年(\d{1,2})月(\d{1,2})日${S}*(上午|下午|晚上|凌晨|早上|清晨|中午)?(\d{1,2}):(\d{2}):(\d{2})${S}+${TZ}`,
  ),
  ja: new RegExp(String.raw`(\d{4})/(\d{1,2})/(\d{1,2})${S}+(\d{1,2}):(\d{2}):(\d{2})${S}+${TZ}`),
  en: new RegExp(
    String.raw`(${MONTHS.join('|')})[a-z]*\.?${S}+(\d{1,2}),${S}+(\d{4}),${S}+(\d{1,2}):(\d{2}):(\d{2})${S}*(AM|PM)${S}+${TZ}`,
  ),
}
const ORDER: Exclude<DateFormatId, 'iso'>[] = ['zh-TW', 'ja', 'en']

/** 文字列の中から、最初に見つかった既知の日付形式を返す。どれにも当てはまらなければ null */
export function detectDateFormat(s: string): DateFormatId | null {
  for (const id of ORDER) if (RX[id].test(s)) return id
  return null
}

const toMin = (y: number, mo: number, d: number, h: number, mi: number) => Date.UTC(y, mo - 1, d, h, mi) / 60000

/** 指定した形式で解析する。時刻は書かれたとおり現地時刻として扱う */
export function parseLocalDate(s: string, f: DateFormatId): { tm: number; tz: string } | null {
  if (f === 'iso') return null
  const m = RX[f].exec(s)
  if (!m) return null
  if (f === 'ja') return { tm: toMin(+m[1], +m[2], +m[3], +m[4], +m[5]), tz: m[7] }
  if (f === 'en') {
    let h = +m[4] % 12
    if (m[7] === 'PM') h += 12
    return { tm: toMin(+m[3], MONTHS.indexOf(m[1]) + 1, +m[2], h, +m[5]), tz: m[8] }
  }
  // zh-TW：時間帯の表記の対応は build_data.py を踏襲
  let h = +m[5]
  const p = m[4] ?? ''
  if ((p === '下午' || p === '晚上') && h < 12) h += 12
  if ((p === '凌晨' || p === '上午' || p === '早上' || p === '清晨') && h === 12) h = 0
  if (p === '中午' && h < 11) h += 12
  return { tm: toMin(+m[1], +m[2], +m[3], h, +m[6]), tz: m[8] }
}
