// シェアカードのデータモデル（純粋関数）。
// プライバシーのルール：動画タイトルは、自分でチャンネルを選んで作る replays（よく見返した動画）にだけ入れる。ほかのカードには一切入れない。
// 日付は「YYYY年M月」まで、時刻は入れない。hideNames のときはチャンネル名を「チャンネル①」…に、replays ではタイトルも「動画①」…に置き換える
// （タイトルからチャンネルが分かってしまうため）
import type { Stats } from '../../core/stats'
import type { Ctx } from '../../core/stats/select'
import { SLOTS, colorOf } from '../../core/stats/select'
import { channelProfile } from '../../core/stats/profile'
import { compareChannels, type ComparePanel } from '../../core/stats/compare'
import { WD, fmt, hourJP } from '../../core/format'

export type CardKind = 'year' | 'top5' | 'rhythm' | 'encounter' | 'compare' | 'ranking' | 'replays' | 'replaysBy'

export interface CardRow {
  label: string
  n: number
  /** CSS 変数名（'--s1' など）。描画時に実際の色コードへ置き換える */
  color: string
  /** replays：動画のチャンネル名 */
  sub?: string
}
export interface CardFact {
  k: string
  v: string
  u?: string
}
/** compare／replaysBy カードの 1 列（1 チャンネル） */
export interface CardCol {
  label: string
  color: string
  facts: CardFact[]
  /** replaysBy：そのチャンネルのよく見返した動画 */
  rows?: CardRow[]
}
export interface CardModel {
  kind: CardKind
  /** 期間：「2024年1月〜2025年2月」 */
  period: string
  heading: string
  /** encounter：チャンネル名。ranking／replays：「すぺしゃりて 23 チャンネルの中で」 */
  subject?: string
  cols?: CardCol[]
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
  { kind: 'compare', label: 'チャンネル比較' },
  { kind: 'ranking', label: '選んだ中のランキング' },
  { kind: 'replays', label: 'よく見返した動画' },
]
// replaysBy は一覧に出さず、replays の中の「チャンネルごと」の切り替えで使う
/** 画像に動画タイトルが入るカード */
export const HAS_TITLES: CardKind[] = ['replays', 'replaysBy']
/** 選ぶチャンネルの数。compare は列の幅（名前が読める幅）で 4 つまで。
 *  replays はチャンネルを色で見分けるので、色の数（8）まで。1 つなら「推しの見返した動画」になる */
export const PICK_RANGE: Partial<Record<CardKind, { min: number; max: number }>> = {
  compare: { min: 2, max: 4 },
  ranking: { min: 2, max: Infinity },
  replays: { min: 1, max: 8 },
  // 列の幅：3 列なら 1 列 340px ほどで、2 行のタイトルが頭と終わりまで読める。4 列では頭しか残らない
  replaysBy: { min: 2, max: 3 },
}
export const REPLAYS_PER_CH = 5
export const RANKING_ROWS = 10

const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳'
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

/**
 * compare／ranking の色。ページ上の色（選択中ならその色、未選択なら全期間上位の色）を優先し、
 * 色のないチャンネルには空いている色を並び順に割り当てる（8 色を超えた分は灰色）。
 * colorOf だけだと、ページで別のチャンネルを選んでいるとき全部灰色になってしまう
 */
function pickColors(chs: number[], ctx: Ctx) {
  const m = new Map<number, string>()
  for (const c of chs) {
    const s = colorOf(c, ctx.f, ctx.g)
    if (s !== '--other' && ![...m.values()].includes(s)) m.set(c, s)
  }
  const used = new Set(m.values())
  const free = SLOTS.filter((s) => !used.has(s))
  for (const c of chs) if (!m.has(c) && free.length) m.set(c, free.shift()!)
  return (c: number) => m.get(c) ?? '--other'
}

/** 2 回以上見た動画。削除済み（タイトルなし）は出せないので除く。同数なら最後に見たのが新しい順 */
function replayed(ctx: Ctx, p: ComparePanel) {
  return [...p.vc]
    .filter(([v, n]) => n >= 2 && ctx.ds.videos[v].title)
    .map(([v, n]) => ({ v, n, c: p.c, last: p.vl.get(v)! }))
}
const byReplays = (a: { n: number; last: number }, b: { n: number; last: number }) => b.n - a.n || b.last - a.last

export const shareText = (period: string, url: string) => `${period}の YouTube 視聴履歴を分析しました #視聴履歴分析 ${url}`

export function buildCardModel(
  kind: CardKind,
  s: Stats,
  ctx: Ctx,
  opt: { hideNames: boolean; channel?: number; channels?: number[]; unit?: string },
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
  let vidNo = 0
  const vidLabel = (v: number) => (opt.hideNames ? `動画${CIRCLED[vidNo++] ?? vidNo}` : ctx.ds.videos[v].title!)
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
    // compare と ranking は選んだチャンネルを直接数える（「選んだチャンネルだけで集計」の絞り込みとは別の選択なので、それには左右されない）
    case 'compare': {
      const { panels } = compareChannels(ctx, opt.channels ?? [])
      const color = pickColors(opt.channels ?? [], ctx)
      const cols = panels.map((p) => ({
        label: name(p.c),
        color: color(p.c),
        facts: [
          { k: '視聴回数', v: fmt(p.n), u: '回' },
          { k: '見た日数', v: fmt(p.days), u: '日' },
          { k: '見た動画', v: fmt(p.videos), u: '本' },
          { k: 'よく見る時間帯', v: p.n ? hourJP(argmax(p.hours)) : '—' },
          { k: 'いちばん見た月', v: p.pkM >= 0 ? monthJP(p.pkM) : '—' },
        ],
      }))
      return { ...base, basis: basisOf(ctx, false), heading: 'チャンネル比較', cols }
    }
    case 'replays': {
      const chs = opt.channels ?? []
      const { panels } = compareChannels(ctx, chs)
      const vids = panels.flatMap((p) => replayed(ctx, p)).sort(byReplays)
      const shown = vids.slice(0, RANKING_ROWS)
      const color = pickColors([...new Set(shown.map((x) => x.c))], ctx)
      return {
        ...base,
        basis: basisOf(ctx, false),
        heading: `よく見返した動画 Top ${shown.length}`,
        subject: opt.unit ? `${opt.unit} ${chs.length} チャンネルの中で` : chs.length === 1 ? name(chs[0]) : `選んだ ${chs.length} チャンネルの中で`,
        rows: shown.map((x) => ({
          label: vidLabel(x.v),
          n: x.n,
          color: color(x.c),
          sub: name(x.c),
        })),
      }
    }
    case 'replaysBy': {
      const chs = opt.channels ?? []
      const { panels } = compareChannels(ctx, chs)
      const color = pickColors(chs, ctx)
      const cols = panels.map((p) => {
        const label = name(p.c)
        const rows = replayed(ctx, p)
          .sort(byReplays)
          .slice(0, REPLAYS_PER_CH)
          .map((x) => ({ label: vidLabel(x.v), n: x.n, color: color(p.c) }))
        return { label, color: color(p.c), facts: [], rows }
      })
      return { ...base, basis: basisOf(ctx, false), heading: 'よく見返した動画', subject: `チャンネルごとの Top ${REPLAYS_PER_CH}`, cols }
    }
    case 'ranking': {
      const chs = opt.channels ?? []
      const { panels } = compareChannels(ctx, chs)
      const ranked = panels.filter((p) => p.n > 0).sort((a, b) => b.n - a.n || a.c - b.c)
      const color = pickColors(ranked.slice(0, RANKING_ROWS).map((p) => p.c), ctx)
      return {
        ...base,
        basis: basisOf(ctx, false),
        heading: `よく見たチャンネル Top ${Math.min(RANKING_ROWS, ranked.length)}`,
        subject: opt.unit ? `${opt.unit} ${chs.length} チャンネルの中で` : `選んだ ${chs.length} チャンネルの中で`,
        rows: ranked.slice(0, RANKING_ROWS).map((p) => ({ label: name(p.c), n: p.n, color: color(p.c) })),
      }
    }
  }
}
