import { computed, inject, provide, reactive, type ComputedRef, type InjectionKey } from 'vue'
import { DEFAULT_SCOPE, buildGlobalIndex, derive, type Derived, type GlobalIndex, type Scope } from '../core/derive'
import { computeAll, type MaybeStats, type Stats } from '../core/stats'
import { SLOTS, colorOf as colorOfRaw, makeCtx, type Ctx, type FilterState } from '../core/stats/select'
import type { Dataset } from '../core/types'
import { ytC, ytV } from '../core/format'

export const MAX_SEL = 8

/** 結果ページの絞り込み状態と集計。ResultPage で 1 回だけ作り、子コンポーネントは useResult() で受け取る */
export function useFilter(ds: Dataset, d: Derived = derive(ds)) {
  const f = reactive<FilterState>({ years: new Set(d.years), sel: [], slot: new Map(), filterOnly: false })
  // 何を視聴として数えるか（ショート、ほとんど見ていないチャンネル）。切り替えると全期間の索引から作り直す
  const scope = reactive<Scope>({ ...DEFAULT_SCOPE })
  const gCache = new Map<string, GlobalIndex>()
  /** scope ごとの索引（組み合わせは 4 通りなので作ったものは取っておく） */
  function indexFor(sc: Scope): GlobalIndex {
    const key = `${sc.shorts}/${sc.minViews}`
    let x = gCache.get(key)
    if (!x) gCache.set(key, (x = buildGlobalIndex(ds, d, { shorts: sc.shorts, minViews: sc.minViews })))
    return x
  }
  const g = computed<GlobalIndex>(() => indexFor(scope))

  // 集計ループの中では reactive proxy に触らない：毎回プレーンなオブジェクトのスナップショットを取る
  const snapshot = (): FilterState => ({ years: new Set(f.years), sel: [...f.sel], slot: new Map(f.slot), filterOnly: f.filterOnly })
  const ctx = computed<Ctx>(() => makeCtx(ds, d, g.value, snapshot()))
  const stats = computed<MaybeStats>(() => computeAll(ctx.value))
  const isAll = computed(() => f.years.size === d.years.length)

  // 年の切り替えは旧サイトと同じ：全期間のときに年を押すとその年だけを選ぶ。最後の 1 年は外せない
  function toggleYear(y: number) {
    if (isAll.value) f.years = new Set([y])
    else if (f.years.has(y)) {
      if (f.years.size > 1) f.years.delete(y)
    } else f.years.add(y)
  }
  function allYears() {
    f.years = new Set(d.years)
  }
  function toggleSel(c: number) {
    const k = f.sel.indexOf(c)
    if (k >= 0) {
      f.sel.splice(k, 1)
      f.slot.delete(c)
      return
    }
    if (f.sel.length >= MAX_SEL) return
    const used = new Set(f.slot.values())
    f.slot.set(c, SLOTS.find((s) => !used.has(s))!)
    f.sel.push(c)
  }
  function clearSel() {
    f.sel.splice(0)
    f.slot.clear()
  }
  /** 選択をまとめて置き換える（グループをまとめて選ぶ）。MAX_SEL を超える分は入れない */
  function selectMany(cs: number[]) {
    clearSel()
    for (const c of cs) toggleSel(c)
  }
  function setFilterOnly(b: boolean) {
    f.filterOnly = b
  }
  function setScope<K extends keyof Scope>(k: K, v: Scope[K]) {
    scope[k] = v
    // 除外したチャンネルが選択に残っていると、比較欄が空のまま残る
    for (const c of [...f.sel]) if (g.value.chTotal[c] === 0) toggleSel(c)
  }
  const colorOf = (c: number) => colorOfRaw(c, f, g.value)

  // 年ごとの視聴回数。期間の軌道に表示する
  const yearCount = computed(() => {
    const m = new Map<number, number>()
    const inc = g.value.inc
    for (let i = 0; i < ds.tm.length; i++) if (inc[i]) m.set(d.Y[i], (m.get(d.Y[i]) ?? 0) + 1)
    return m
  })

  const yearsLabel = computed(() => (isAll.value ? '全期間' : [...f.years].sort().join('、') + '年'))
  const chName = (c: number) => (c >= 0 ? ds.channels[c].name : '（チャンネル不明）')
  const chHref = (c: number) => (c >= 0 && ds.channels[c].id ? ytC(ds.channels[c].id) : undefined)
  const vTitle = (v: number) => (v >= 0 ? (ds.videos[v].title ?? '（削除済み・タイトル不明）') : '（不明）')
  const vHref = (v: number) => (v >= 0 ? ytV(ds.videos[v].id) : undefined)

  const api = {
    ds,
    d,
    g,
    f,
    scope,
    setScope,
    indexFor,
    ctx,
    stats,
    isAll,
    yearCount,
    yearsLabel,
    toggleYear,
    allYears,
    toggleSel,
    clearSel,
    selectMany,
    setFilterOnly,
    colorOf,
    chName,
    chHref,
    vTitle,
    vHref,
  }
  provide(KEY, api)
  return api
}

export type ResultApi = ReturnType<typeof useFilter>
// Symbol.for：dev の HMR でこのモジュールが再実行されても、key が変わらないようにする
const KEY: InjectionKey<ResultApi> = Symbol.for('oshi-tm:result')

export function useResult(): ResultApi {
  const r = inject(KEY)
  if (!r) throw new Error('useResult() は ResultPage の中でだけ使えます')
  return r
}

/** stats が empty でないときだけ中身を返す */
export function useStats(): ComputedRef<Stats | null> {
  const { stats } = useResult()
  return computed(() => ('empty' in stats.value ? null : stats.value))
}

/** 月の目盛り：複数年なら年の変わり目に年を出す */
export function ticksFor(months: number[]): string[] {
  const multi = new Set(months.map((m) => Math.floor(m / 12))).size > 1
  return months.map((m, k) =>
    multi
      ? m % 12 === 0 || k === 0 || Math.floor(m / 12) !== Math.floor(months[k - 1] / 12)
        ? String(Math.floor(m / 12)) + (m % 12 ? '/' + ((m % 12) + 1) : '')
        : ''
      : (m % 12) + 1 + '月',
  )
}
