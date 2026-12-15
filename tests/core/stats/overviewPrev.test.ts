import { describe, expect, it } from 'vitest'
import { computeCounts } from '../../../src/core/stats/counts'
import { computeOverview } from '../../../src/core/stats/overview'
import { ctxOf, makeDataset, type Spec } from '../../helpers/makeDataset'

/** 1 月〜12 月の毎月 1 日・15 日に 1 件ずつ */
const monthly = (y: number, months: number[]): Spec[] =>
  months.flatMap((m) => [1, 15].map((d) => ({ at: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')} 12:00`, ch: 'A', v: `v${y}${m}${d}` })))
const all12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

const overview = (specs: Spec[], year: number) => {
  const ctx = ctxOf(makeDataset(specs), { years: new Set([year]) })
  return computeOverview(ctx, computeCounts(ctx))
}

describe('computeOverview prev（前年比）', () => {
  it('compares the same month-day range when the selected year is partial', () => {
    // 2024 年は 6 月 15 日まで（年の途中で書き出し）。前年はまるごとある
    const o = overview([...monthly(2023, all12), ...monthly(2024, [1, 2, 3, 4, 5, 6])], 2024)
    expect(o.total).toBe(12)
    expect(o.prev).toMatchObject({ y: 2023, total: 12, partial: true })
  })

  it('compares whole years when both are complete', () => {
    const o = overview([...monthly(2023, all12), ...monthly(2024, all12), { at: '2025-01-01 00:00', ch: 'A', v: 'x' }], 2024)
    expect(o.prev).toMatchObject({ y: 2023, total: 24, partial: false })
  })

  it('shows no comparison when the previous year starts later than the range', () => {
    // 履歴が 2023 年 7 月から：2024 年 1〜6 月と比べる前年分が欠けている
    const o = overview([...monthly(2023, [7, 8, 9, 10, 11, 12]), ...monthly(2024, [1, 2, 3, 4, 5, 6])], 2024)
    expect(o.prev).toBeNull()
  })
})
