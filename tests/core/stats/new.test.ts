import { describe, expect, it } from 'vitest'
import { dayView } from '../../../src/core/stats/dayView'
import { succession } from '../../../src/core/stats/succession'
import { aliasesOf, clipGateway } from '../../../src/core/stats/clipGateway'
import { chIndex, ctxOf, di, makeDataset, minOf, type Spec } from '../../helpers/makeDataset'

describe('dayView', () => {
  const ds = makeDataset([
    { at: '2024-03-06 21:00', ch: 'A', v: 'old' },
    { at: '2025-03-01 10:00', ch: 'A', v: 'x' },
    { at: '2025-03-06 22:00', ch: 'B', v: 'b' },
    { at: '2025-03-06 08:00', ch: 'A', v: 'a' },
    { at: '2025-03-06 12:00', ch: 'A', post: true },
  ])
  const ctx = ctxOf(ds)

  it('lists the views of the day in time order, without posts', () => {
    const r = dayView(ctx, di('2025-03-06'))
    expect(r.items.map((x) => x.tm)).toEqual([minOf('2025-03-06 08:00'), minOf('2025-03-06 22:00')])
  })
  it('links to the same day one year earlier only when it has records', () => {
    expect(dayView(ctx, di('2025-03-06')).yearAgo).toBe(di('2024-03-06'))
    expect(dayView(ctx, di('2025-03-01')).yearAgo).toBeNull()
  })
  it('respects the selected-channels filter', () => {
    const only = ctxOf(ds, { sel: [chIndex(ds, 'B')], filterOnly: true })
    expect(dayView(only, di('2025-03-06')).items).toHaveLength(1)
  })
})

describe('succession', () => {
  const specs: Spec[] = []
  const add = (ch: string, month: number, n: number) => {
    for (let k = 0; k < n; k++) specs.push({ at: `2024-${String(month).padStart(2, '0')}-${String(1 + (k % 28)).padStart(2, '0')} 10:${String(k % 60).padStart(2, '0')}`, ch, v: ch + k })
  }
  add('A', 1, 30)
  add('B', 2, 20)
  add('A', 4, 30)
  add('B', 5, 20)
  add('B', 7, 30)
  add('A', 8, 10)
  add('C', 10, 3) // この四半期は合計 < 10 なので対象外
  const ds = makeDataset(specs)
  const ctx = ctxOf(ds)
  const q = (y: number, k: number) => y * 4 + k

  it('merges consecutive quarters with the same top channel', () => {
    expect(succession(ctx, 'quarter')).toEqual([
      { from: q(2024, 0), to: q(2024, 1), c: chIndex(ds, 'A'), n: 60, share: 0.6 },
      { from: q(2024, 2), to: q(2024, 2), c: chIndex(ds, 'B'), n: 30, share: 0.75 },
    ])
  })
  it('works per month', () => {
    expect(succession(ctx, 'month').map((r) => r.c)).toEqual([chIndex(ds, 'A'), chIndex(ds, 'B'), chIndex(ds, 'A'), chIndex(ds, 'B'), chIndex(ds, 'B'), chIndex(ds, 'A')])
  })
})

describe('clipGateway', () => {
  const base = (clipAt: string): Spec[] => {
    const s: Spec[] = [{ at: clipAt, ch: 'まとめ切り抜きch', v: 'clip', title: '【切り抜き】領国つかさの名場面まとめ' }]
    for (let k = 0; k < 20; k++) s.push({ at: `2024-05-${String(11 + (k % 10)).padStart(2, '0')} 2${k % 4}:00`, ch: '領国つかさ / Tsukasa Ryogoku', v: 't' + k, title: '【雑談】おはよう' })
    for (let k = 0; k < 25; k++) s.push({ at: `2024-01-${String(1 + (k % 20)).padStart(2, '0')} 10:00`, ch: '別の配信者', v: 'o' + k, title: '【雑談】' })
    return s
  }

  it('finds the clip watched before first watching the original channel', () => {
    const ds = makeDataset(base('2024-05-01 10:00'))
    const ctx = ctxOf(ds)
    const r = clipGateway(ctx)
    expect(r).toEqual([{ c: chIndex(ds, '領国つかさ / Tsukasa Ryogoku'), clipI: 25, clipC: chIndex(ds, 'まとめ切り抜きch'), gapDays: 10 }])
  })
  it('ignores clips watched after the first view', () => {
    expect(clipGateway(ctxOf(makeDataset(base('2024-06-01 10:00'))))).toEqual([])
  })
  it('does not use agency names in channel names as aliases', () => {
    expect(aliasesOf('栞葉るり / Shioriha Ruri【にじさんじ】')).toEqual(['栞葉るり', 'shioriha ruri'])
    expect(aliasesOf('夜見れな/yorumi rena【にじさんじ所属】')).toEqual(['夜見れな', 'yorumi rena'])
  })

  it('ignores aliases shared by several channels', () => {
    const s = base('2024-05-01 10:00').map((x) => (x.ch === '領国つかさ / Tsukasa Ryogoku' ? { ...x, ch: '領国つかさ【共通ユニット】' } : x))
    for (let k = 0; k < 3; k++) s.push({ at: `2024-02-0${k + 1} 10:00`, ch: '別人【共通ユニット】', v: 'z' + k, title: '雑談' })
    s[0] = { ...s[0], title: '【切り抜き】共通ユニットの名場面' }
    expect(clipGateway(ctxOf(makeDataset(s)))).toEqual([])
  })

  it('ignores clips more than 180 days earlier', () => {
    expect(clipGateway(ctxOf(makeDataset(base('2023-10-01 10:00'))))).toEqual([])
  })
})
