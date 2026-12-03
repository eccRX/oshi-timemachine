import { computed, inject, provide, reactive, type ComputedRef, type InjectionKey } from 'vue'
import { buildGlobalIndex, derive, type Derived, type GlobalIndex } from '../core/derive'
import { computeAll, type MaybeStats, type Stats } from '../core/stats'
import { SLOTS, colorOf as colorOfRaw, makeCtx, type Ctx, type FilterState } from '../core/stats/select'
import type { Dataset } from '../core/types'
import { ytC, ytV } from '../core/format'

export const MAX_SEL = 8

/** 結果頁的篩選狀態與統計。ResultPage 建立一次，子元件用 useResult() 取得 */
export function useFilter(ds: Dataset, d: Derived = derive(ds), g: GlobalIndex = buildGlobalIndex(ds, d)) {
  const f = reactive<FilterState>({ years: new Set(d.years), sel: [], slot: new Map(), filterOnly: false })

  // 統計迴圈裡不要碰 reactive proxy：每次都取一份純物件快照
  const snapshot = (): FilterState => ({ years: new Set(f.years), sel: [...f.sel], slot: new Map(f.slot), filterOnly: f.filterOnly })
  const ctx = computed<Ctx>(() => makeCtx(ds, d, g, snapshot()))
  const stats = computed<MaybeStats>(() => computeAll(ctx.value))
  const isAll = computed(() => f.years.size === d.years.length)

  // 年份的切換規則照舊站：全期間時點某一年 → 只選那一年；最後一年不能取消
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
  function setFilterOnly(b: boolean) {
    f.filterOnly = b
  }
  const colorOf = (c: number) => colorOfRaw(c, f, g)

  // 各年份的觀看次數（影片＋Music），給期間軌道顯示
  const yearCount = new Map<number, number>()
  for (let i = 0; i < ds.tm.length; i++) if (ds.k[i] !== 2) yearCount.set(d.Y[i], (yearCount.get(d.Y[i]) ?? 0) + 1)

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
    ctx,
    stats,
    isAll,
    yearCount,
    yearsLabel,
    toggleYear,
    allYears,
    toggleSel,
    clearSel,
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
// Symbol.for：dev 的 HMR 重新執行這個模組時，key 仍然相同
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
