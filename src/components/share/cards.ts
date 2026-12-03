// シェアカードのデータモデル（純粋関数）。
// プライバシーのルール：モデルには動画タイトルを一切入れない。日付は「YYYY年M月」まで、時刻は入れない。hideNames のときはチャンネル名を「チャンネル①」…に置き換える
import type { Stats } from '../../core/stats'
import type { Ctx } from '../../core/stats/select'
import { colorOf } from '../../core/stats/select'
import { channelProfile } from '../../core/stats/profile'
import { WD, fmt, hourJP } from '../../core/format'

export type CardKind = 'year' | 'top5' | 'rhythm' | 'encounter'

export interface CardRow {
  label: string
  n: number
  /** CSS 変数名（'--s1' など）。描画時に実際の色コードへ置き換える */
  color: string
}
export interface CardFact {
  k: string
  v: string
  u?: string
}
export interface CardModel {
  kind: CardKind
  /** 期間：「2024年1月〜2025年2月」 */
  period: string
  heading: string
  /** encounter カードのチャンネル名 */
  subject?: string
  /** 集計の条件（ショート・少ないチャンネルを除いた、選んだチャンネルだけ、など）。全部を数えているときはない */
  basis?: string
  facts: CardFact[]
  rows: CardRow[]
  /** heat[曜日 0=月][時 0..23] */
  heat?: number[][]
}

export const CARD_KINDS: { kind: CardKind; label: string }[] = [
  { kind: 'year', label: '期間のまとめ' },
  { kind: 'top5', label: 'よく見たチャンネル' },
  { kind: 'rhythm', label: '曜日と時間帯' },
  { kind: 'encounter', label: '初回視聴の記録' },
]

const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩'
const monthJP = (mi: number) => `${Math.floor(mi / 12)}年${(mi % 12) + 1}月`
const argmax = (a: number[]) => a.reduce((best, v, i) => (v > a[best] ? i : best), 0)

export function periodLabel(s: Stats): string {
  const a = s.months[0]
  const b = s.months[s.months.length - 1]
  return a === b ? monthJP(a) : `${monthJP(a)}〜${monthJP(b)}`
}

/** 数字だけ見た人が「履歴の全部」と受け取らないよう、除いたものと絞り込みを一文にする */
function basisOf(ctx: Ctx, withFilter: boolean): string | undefined {
  const { scope } = ctx.g
  const excl = [!scope.shorts && 'ショート', scope.minViews > 0 && `視聴 ${scope.minViews} 回未満のチャンネル`].filter(Boolean).join('と')
  const n = withFilter && ctx.f.filterOnly ? ctx.f.sel.length : 0
  if (n && excl) return `選んだ ${n} チャンネルだけで集計（${excl}は除く）`
  if (n) return `選んだ ${n} チャンネルだけで集計`
  return excl ? `${excl}を除いて集計` : undefined
}

export const shareText = (period: string, url: string) => `${period}の YouTube 視聴履歴を分析しました #視聴履歴分析 ${url}`

export function buildCardModel(
  kind: CardKind,
  s: Stats,
  ctx: Ctx,
  opt: { hideNames: boolean; channel?: number },
): CardModel {
  // 1 枚のカードの中では、同じチャンネルには常に同じ記号を割り当てる
  const alias = new Map<number, string>()
  const name = (c: number) => {
    if (!opt.hideNames) return c >= 0 ? ctx.ds.channels[c].name : '（チャンネル不明）'
    if (!alias.has(c)) alias.set(c, `チャンネル${CIRCLED[alias.size] ?? alias.size + 1}`)
    return alias.get(c)!
  }
  const top = (k: number): CardRow[] =>
    s.topCh.slice(0, k).map((c) => ({ label: name(c), n: s.cc[c], color: colorOf(c, ctx.f, ctx.g) }))
  const base = { kind, period: periodLabel(s), basis: basisOf(ctx, true), facts: [] as CardFact[], rows: [] as CardRow[] }

  switch (kind) {
    case 'year':
      return {
        ...base,
        heading: '視聴履歴のまとめ',
        facts: [
          { k: '視聴回数', v: fmt(s.total), u: '回' },
          { k: 'チャンネル数', v: fmt(s.channels) },
          { k: '視聴が多い時間帯', v: s.peaks.map(hourJP).join('、') },
          { k: '最長連続視聴', v: fmt(s.streak.n), u: '日' },
        ],
        rows: top(5),
      }
    case 'top5':
      return { ...base, heading: 'よく見たチャンネル Top 5', rows: top(5) }
    case 'rhythm': {
      return {
        ...base,
        heading: '曜日と時間帯',
        facts: [
          { k: '視聴が多い時間帯', v: s.peaks.map(hourJP).join('、') },
          { k: '最も多い曜日', v: WD[argmax(s.weekday)] + '曜日' },
        ],
        heat: s.heat.map((r) => [...r]),
      }
    }
    case 'encounter': {
      const c = opt.channel ?? ctx.f.sel[0] ?? s.topCh[0]
      const p = channelProfile(ctx, c)
      const { d } = ctx
      const facts: CardFact[] = p
        ? [
            // 記録の開始時点ですでに見ていた場合、本当の初回はもっと前
            { k: '初めて見た月', v: monthJP(d.MI[p.first]), u: p.fromStart ? '以前' : undefined },
            p.hook === null
              ? { k: '7日で10回に達するまで', v: 'まだ' }
              : { k: '7日で10回に達するまで', v: fmt(d.DI[p.hook] - d.DI[p.first]), u: '日' },
            { k: '累計', v: fmt(p.total), u: '回' },
            { k: '最も多く見た月', v: monthJP(p.pkM) },
          ]
        : []
      // 初回視聴の記録は全期間で計算しているので、期間も記録全体の範囲を出す
      const all = `${monthJP(d.MI[0])}〜${monthJP(d.MI[d.MI.length - 1])}`
      // 同じ理由で「選んだチャンネルだけ」の絞り込みも効かない（scope の除外は効く）
      return { ...base, period: all, basis: basisOf(ctx, false), heading: '初回視聴の記録', subject: name(c), facts }
    }
  }
}
