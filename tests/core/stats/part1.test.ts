import { describe, expect, it } from 'vitest'
import { computeAll } from '../../../src/core/stats'
import { colorOf, selectRecords } from '../../../src/core/stats/select'
import { buildGlobalIndex, derive } from '../../../src/core/derive'
import { chIndex, ctxOf, di, emptyFilter, makeDataset } from '../../helpers/makeDataset'

const ds = makeDataset([
  { at: '2024-01-01 23:50', ch: 'A', v: 'v1' },
  { at: '2024-01-02 00:10', ch: 'A', v: 'v2' },
  { at: '2024-01-02 00:35', ch: 'A', v: 'v1' },
  { at: '2024-01-02 03:00', ch: 'B', v: 'v3' },
  { at: '2024-01-03 12:00', ch: 'B', v: 'v4', title: null },
  { at: '2024-01-03 12:05', ch: 'B', post: true },
])

describe('derive', () => {
  it('derives calendar fields with Monday = 0', () => {
    const d = derive(ds)
    expect(d.years).toEqual([2024])
    expect(d.WD[0]).toBe(0) // 2024-01-01 は月曜日
    expect(d.HR[0]).toBe(23)
    expect(d.MI[0]).toBe(2024 * 12)
    expect(d.DI[0]).toBe(di('2024-01-01'))
  })
})

describe('computeAll (part 1)', () => {
  const ctx = ctxOf(ds)
  const s = computeAll(ctx)
  if ('empty' in s) throw new Error('unexpected empty')

  it('computes overview tiles', () => {
    expect(s.total).toBe(5)
    expect(s.channels).toBe(2)
    expect(s.videos).toBe(4)
    expect(s.activeDays).toBe(3)
    expect(s.removed).toBe(1)
  })

  it('finds the longest daily streak', () => {
    expect(s.streak).toEqual({ n: 3, from: di('2024-01-01'), to: di('2024-01-03') })
  })

  it('joins records ≤ 30 minutes apart into one session', () => {
    expect(s.session!.n).toBe(3)
    expect(s.session!.dur).toBe(45)
    expect(s.session!.top).toEqual([chIndex(ds, 'A'), 3])
  })

  it('counts night viewing only between 1:00 and 4:59', () => {
    expect(s.night).toBe(1)
    expect(ctx.ds.c[s.latest]).toBe(chIndex(ds, 'B'))
  })

  it('finds the busiest day and the day-repeat record', () => {
    expect(s.busiest.d).toBe(di('2024-01-02'))
    expect(s.busiest.n).toBe(3)
    expect(s.dayRep).toBeNull() // v1 の 2 回は日をまたいでいるので、同じ日の繰り返しはない
    const r = computeAll(
      ctxOf(
        makeDataset([
          { at: '2024-02-01 10:00', ch: 'A', v: 'x' },
          { at: '2024-02-01 11:00', ch: 'A', v: 'x' },
          { at: '2024-02-01 12:00', ch: 'A', v: 'y' },
        ]),
      ),
    )
    if ('empty' in r) throw new Error('unexpected empty')
    expect(r.dayRep).toMatchObject({ n: 2, d: di('2024-02-01') })
  })

  it('builds the weekday × hour heat map', () => {
    expect(s.heat[0][23]).toBe(1)
    expect(s.hours.reduce((a, b) => a + b, 0)).toBe(5)
  })
})

describe('colorOf', () => {
  const ctx = ctxOf(ds)
  const a = chIndex(ds, 'A')
  it('follows the global top 8 when nothing is selected', () => {
    expect(ctx.g.gtop[0]).toBe(a)
    expect(colorOf(a, emptyFilter([2024]), ctx.g)).toBe('--s1')
    expect(colorOf(999, emptyFilter([2024]), ctx.g)).toBe('--other')
  })
  it('follows the selection slot when channels are selected', () => {
    const f = { ...emptyFilter([2024]), sel: [a], slot: new Map([[a, '--s3']]) }
    expect(colorOf(a, f, ctx.g)).toBe('--s3')
    expect(colorOf(chIndex(ds, 'B'), f, ctx.g)).toBe('--other')
  })
})

describe('selectRecords', () => {
  it('keeps only selected channels when filterOnly is on', () => {
    const d = derive(ds)
    const a = chIndex(ds, 'A')
    const W = selectRecords(ds, d, buildGlobalIndex(ds, d), { ...emptyFilter([2024]), sel: [a], filterOnly: true })
    expect(W.length).toBe(3)
    expect([...W].every((i) => ds.c[i] === a)).toBe(true)
  })
  it('filters by year', () => {
    const d = derive(ds)
    expect(selectRecords(ds, d, buildGlobalIndex(ds, d), emptyFilter([2025])).length).toBe(0)
  })
})

describe('rewatch and session thresholds', () => {
  const one = computeAll(ctxOf(makeDataset([{ at: '2024-05-05 10:00', ch: 'A', v: 'v1' }, { at: '2024-05-06 10:00', ch: 'A', v: 'v2' }])))
  it('does not list videos watched only once as rewatches', () => {
    if ('empty' in one) throw new Error('unexpected empty')
    expect(one.rewatch).toEqual([])
  })
  it('has no longest session when every session is a single video', () => {
    if ('empty' in one) throw new Error('unexpected empty')
    expect(one.session).toBeNull()
  })
})

describe('tiny datasets', () => {
  it('returns empty when there are only posts', () => {
    expect(computeAll(ctxOf(makeDataset([{ at: '2024-05-05 10:00', ch: 'A', post: true }])))).toEqual({ empty: true })
  })
  it('does not throw with a single record', () => {
    expect(() => computeAll(ctxOf(makeDataset([{ at: '2024-05-05 10:00', ch: 'A', v: 'v1' }])))).not.toThrow()
  })
  it('does not throw with a single record without channel', () => {
    expect(() => computeAll(ctxOf(makeDataset([{ at: '2024-05-05 10:00', v: 'v1', title: null }])))).not.toThrow()
  })
})
