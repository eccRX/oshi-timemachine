import { describe, expect, it } from 'vitest'
import { detectDateFormat, parseLocalDate } from '../../../src/core/parse/dates'

const tm = (y: number, mo: number, d: number, h: number, mi: number) => Date.UTC(y, mo - 1, d, h, mi) / 60000

describe('parseLocalDate', () => {
  it('parses Japanese dates', () => {
    expect(parseLocalDate('2024/12/02 19:27:13 JST', 'ja')).toEqual({ tm: tm(2024, 12, 2, 19, 27), tz: 'JST' })
    expect(parseLocalDate('2024/1/2 3:04:05 JST', 'ja')!.tm).toBe(tm(2024, 1, 2, 3, 4))
  })
  it('parses English dates including narrow no-break spaces', () => {
    expect(parseLocalDate('Dec 2, 2024, 7:27:13 PM JST', 'en')!.tm).toBe(tm(2024, 12, 2, 19, 27))
    expect(parseLocalDate('Dec 2, 2024, 7:27:13 PM JST', 'en')!.tm).toBe(tm(2024, 12, 2, 19, 27))
    expect(parseLocalDate('Jan 1, 2024, 12:05:00 AM GMT+09:00', 'en')).toEqual({ tm: tm(2024, 1, 1, 0, 5), tz: 'GMT+09:00' })
    expect(parseLocalDate('Jan 1, 2024, 12:05:00 PM UTC', 'en')!.tm).toBe(tm(2024, 1, 1, 12, 5))
  })
  it('parses Traditional Chinese dates with day periods', () => {
    expect(parseLocalDate('2026年12月2日 晚上7:27:00 CST', 'zh-TW')!.tm).toBe(tm(2026, 12, 2, 19, 27))
    expect(parseLocalDate('2026年1月5日 凌晨12:10:00 CST', 'zh-TW')!.tm).toBe(tm(2026, 1, 5, 0, 10))
    expect(parseLocalDate('2026年1月5日 中午12:10:00 CST', 'zh-TW')!.tm).toBe(tm(2026, 1, 5, 12, 10))
    expect(parseLocalDate('2026年1月5日 上午9:10:00 CST', 'zh-TW')!.tm).toBe(tm(2026, 1, 5, 9, 10))
  })
  it('returns null for mismatched formats', () => {
    expect(parseLocalDate('2026年1月5日 上午9:10:00 CST', 'ja')).toBeNull()
  })
})

describe('detectDateFormat', () => {
  it('detects known formats inside surrounding markup', () => {
    expect(detectDateFormat('Watched x<br>2026年12月2日 晚上7:27:00 CST<br>')).toBe('zh-TW')
    expect(detectDateFormat('<br>2024/12/02 19:27:13 JST<br>')).toBe('ja')
    expect(detectDateFormat('<br>Dec 2, 2024, 7:27:13 PM JST<br>')).toBe('en')
  })
  it('returns null for unsupported locales', () => {
    expect(detectDateFormat('2024. 12. 2. 오후 7:27:13 KST')).toBeNull()
  })
})
