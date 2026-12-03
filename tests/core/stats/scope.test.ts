import { describe, expect, it } from 'vitest'
import { buildDataset } from '../../../src/core/dataset'
import { DEFAULT_SCOPE, MIN_VIEWS_CHOICES, buildGlobalIndex, derive } from '../../../src/core/derive'
import { computeAll } from '../../../src/core/stats'
import type { ParseResult, RawRecord } from '../../../src/core/types'
import { chIndex, ctxOf, makeDataset, type Spec } from '../../helpers/makeDataset'

const views = (ch: string, n: number, title = (k: number) => `動画 ${ch}${k}`): Spec[] =>
  Array.from({ length: n }, (_, k) => ({ at: `2024-01-${String(1 + (k % 28)).padStart(2, '0')} ${String(k % 24).padStart(2, '0')}:00`, ch, v: `${ch}${k}`, title: title(k) }))

describe('community posts', () => {
  it('are dropped from the dataset and only counted in meta', () => {
    const rec = (o: Partial<RawRecord>): RawRecord => ({ tm: 0, kind: 0, title: 't', videoId: 'AAAAAAAAAA1', channelName: 'A', channelId: 'UCA', ...o })
    const pr: ParseResult = {
      records: [rec({ tm: 1 }), rec({ tm: 2, kind: 2, videoId: null, channelName: 'P', channelId: 'UCP' })],
      dateFormat: 'ja',
      tzLabel: 'JST',
      skipped: { noLink: 0 },
      failed: { count: 0, samples: [] },
    }
    const ds = buildDataset(pr, 'html', 'x')
    expect(ds.tm.length).toBe(1)
    expect(ds.channels.map((c) => c.name)).toEqual(['A'])
    expect(ds.meta.skipped.posts).toBe(1)
  })
})

describe('scope: shorts and small channels', () => {
  // 初期状態のしきい値は 10 回
  const MIN = DEFAULT_SCOPE.minViews
  it('defaults to excluding channels under 10 views', () => {
    expect(MIN).toBe(10)
  })
  const ds = makeDataset([
    ...views('A', MIN),
    ...views('B', MIN - 1),
    // C：通常の動画 9 回 + #shorts 1 回。ショートを含めたときだけ 10 回に届く
    ...views('C', MIN, (k) => (k === 0 ? 'かわいい #shorts' : `動画 C${k}`)),
    ...views('S', 3, () => '猫 #Shorts'),
    { at: '2024-02-01 10:00', v: 'gone', title: null },
  ])
  const A = chIndex(ds, 'A')
  const B = chIndex(ds, 'B')
  const C = chIndex(ds, 'C')

  it('includes everything when nothing is excluded', () => {
    expect(ctxOf(ds).W.length).toBe(ds.tm.length)
  })

  it('by default drops #shorts and channels watched fewer than 10 times overall', () => {
    const ctx = ctxOf(ds, {}, DEFAULT_SCOPE)
    const chs = new Set([...ctx.W].map((i) => ds.c[i]))
    expect(chs.has(A)).toBe(true)
    expect(chs.has(B)).toBe(false)
    expect(chs.has(C)).toBe(false)
    expect([...ctx.W].some((i) => ds.videos[ds.v[i]]?.title?.includes('#')))
      .toBe(false)
  })

  it('keeps records without a channel (deleted videos)', () => {
    const ctx = ctxOf(ds, {}, DEFAULT_SCOPE)
    expect([...ctx.W].some((i) => ds.c[i] < 0)).toBe(true)
  })

  it('counts a channel after the shorts setting is applied', () => {
    const ctx = ctxOf(ds, {}, { shorts: true, minViews: MIN })
    const chs = new Set([...ctx.W].map((i) => ds.c[i]))
    expect(chs.has(C)).toBe(true)
    expect(chs.has(B)).toBe(false)
  })

  it('can add small channels back', () => {
    const ctx = ctxOf(ds, {}, { shorts: false, minViews: 0 })
    const chs = new Set([...ctx.W].map((i) => ds.c[i]))
    expect(chs.has(B)).toBe(true)
  })

  it('reports how much is hidden', () => {
    const g = buildGlobalIndex(ds, derive(ds), DEFAULT_SCOPE)
    expect(g.hidden.shorts).toBe(4)
    // B（9 回）と C（ショートを除くと 9 回）、S（ショートを除くと 0 回）は数えない
    expect(g.hidden.minorChannels).toBe(2)
    expect(g.hidden.minorViews).toBe(18)
  })

  it('gives colors and totals only to included channels', () => {
    const g = buildGlobalIndex(ds, derive(ds), DEFAULT_SCOPE)
    expect(g.gtop).toEqual([A])
    expect(g.chTotal[B]).toBe(0)
  })

  it('computes stats on the included records only', () => {
    const s = computeAll(ctxOf(ds, {}, DEFAULT_SCOPE))
    if ('empty' in s) throw new Error('unexpected empty')
    expect(s.total).toBe(MIN + 1)
    expect(s.channels).toBe(1)
  })
})

describe('scope: threshold for small channels', () => {
  const ds = makeDataset([...views('X', 2), ...views('Y', 4), ...views('Z', 7), ...views('W', 12)])
  const hiddenNames = (minViews: number) => {
    const g = buildGlobalIndex(ds, derive(ds), { shorts: true, minViews })
    return ds.channels.filter((_, c) => g.chTotal[c] === 0).map((c) => c.name)
  }

  it('offers 3, 5 and 10 views, plus not excluding at all', () => {
    expect(MIN_VIEWS_CHOICES).toEqual([0, 3, 5, 10])
  })

  it('excludes channels below the chosen number of views', () => {
    expect(hiddenNames(0)).toEqual([])
    expect(hiddenNames(3)).toEqual(['X'])
    expect(hiddenNames(5)).toEqual(['X', 'Y'])
    expect(hiddenNames(10)).toEqual(['X', 'Y', 'Z'])
  })

  it('reports the hidden amount for the chosen threshold', () => {
    const g = buildGlobalIndex(ds, derive(ds), { shorts: true, minViews: 5 })
    expect(g.hidden.minorChannels).toBe(2)
    expect(g.hidden.minorViews).toBe(6)
    expect(ctxOf(ds, {}, { shorts: true, minViews: 5 }).W.length).toBe(19)
  })
})
