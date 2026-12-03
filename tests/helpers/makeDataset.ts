import { buildDataset } from '../../src/core/dataset'
import { buildGlobalIndex, derive, type Scope } from '../../src/core/derive'
import { makeCtx, type FilterState } from '../../src/core/stats/select'
import type { Dataset, Kind, RawRecord } from '../../src/core/types'

export interface Spec {
  /** 'YYYY-MM-DD HH:MM'（現地時刻） */
  at: string
  ch?: string
  v?: string
  title?: string | null
  post?: boolean
  music?: boolean
}

export const minOf = (at: string) => {
  const [d, t] = at.split(' ')
  const [y, m, day] = d.split('-').map(Number)
  const [h, mi] = (t ?? '00:00').split(':').map(Number)
  return Date.UTC(y, m - 1, day, h, mi) / 60000
}
export const di = (date: string) => Math.floor(minOf(date + ' 00:00') / 1440)

export function makeDataset(specs: Spec[]): Dataset {
  const records: RawRecord[] = specs
    .map((s) => ({
      tm: minOf(s.at),
      kind: (s.post ? 2 : s.music ? 1 : 0) as Kind,
      title: s.title === undefined ? `動画 ${s.v ?? ''}` : s.title,
      videoId: s.post ? null : (s.v ?? null),
      channelName: s.ch ?? null,
      channelId: s.ch ? `UC_${s.ch}` : null,
    }))
    .sort((a, b) => a.tm - b.tm)
  return buildDataset({ records, dateFormat: 'ja', tzLabel: 'JST', skipped: { noLink: 0 }, failed: { count: 0, samples: [] } }, 'html', 'test')
}

export const emptyFilter = (years: number[]): FilterState => ({ years: new Set(years), sel: [], slot: new Map(), filterOnly: false })

/** scope を省略するとすべての記録を含める（既存のテストは除外ルールと無関係に書かれている） */
export function ctxOf(ds: Dataset, f?: Partial<FilterState>, scope?: Scope) {
  const d = derive(ds)
  const g = buildGlobalIndex(ds, d, scope)
  return makeCtx(ds, d, g, { ...emptyFilter(d.years), ...f })
}

export const chIndex = (ds: Dataset, name: string) => ds.channels.findIndex((c) => c.name === name)
