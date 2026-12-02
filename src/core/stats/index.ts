import { computeBreakdown, type Breakdown } from './breakdown'
import { computeCounts, type Counts } from './counts'
import { computeFunFacts, type FunFacts } from './funFacts'
import { computeOverview, type Overview } from './overview'
import type { Ctx } from './select'
import { computeTime, type TimeStats } from './time'

export type Stats = Counts & Overview & FunFacts & TimeStats & Breakdown
export type MaybeStats = Stats | { empty: true }

/** 依篩選條件算出整頁的統計。沒有任何影片／Music 記錄時回傳 { empty: true } */
export function computeAll(ctx: Ctx): MaybeStats {
  if (!ctx.W.length) return { empty: true }
  const b = computeCounts(ctx)
  const time = computeTime(ctx, b)
  return {
    ...b,
    ...computeOverview(ctx, b),
    ...time,
    ...computeFunFacts(ctx, b, time.hours),
    ...computeBreakdown(ctx),
  }
}
