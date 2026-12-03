import { computeBreakdown, type Breakdown } from './breakdown'
import { computeChannels, type ChannelStats } from './channels'
import { computeCounts, type Counts } from './counts'
import { computeFunFacts, type FunFacts } from './funFacts'
import { computeOverview, type Overview } from './overview'
import type { Ctx } from './select'
import { computeTime, type TimeStats } from './time'
import { computeTitles, type TitleStats } from './titles'

export type Stats = Counts & Overview & FunFacts & TimeStats & Breakdown & ChannelStats & TitleStats
export type MaybeStats = Stats | { empty: true }

/** 絞り込み条件に応じてページ全体の集計を計算する。動画／Music の記録が 1 件もなければ { empty: true } を返す */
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
    ...computeChannels(ctx, b, time),
    ...computeTitles(ctx),
  }
}
