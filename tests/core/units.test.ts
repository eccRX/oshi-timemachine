import { describe, expect, it } from 'vitest'
import { unitFor, watchedUnits } from '../../src/core/stats/units'
import { chIndex, makeDataset } from '../helpers/makeDataset'

// チャンネル ID はテスト用データセットでは `UC_<名前>`
const ds = makeDataset([
  { at: '2024-01-01 10:00', ch: 'A', v: 'a1' },
  { at: '2024-01-02 10:00', ch: 'A', v: 'a2' },
  { at: '2024-01-03 10:00', ch: 'B', v: 'b1', title: '切り抜き #shorts' },
  { at: '2024-01-04 10:00', ch: 'C', v: 'c1' },
  { at: '2024-01-05 10:00', ch: 'D', v: 'd1' },
])
const [A, B, C, D] = ['A', 'B', 'C', 'D'].map((n) => chIndex(ds, n))
const units = [
  { name: 'X', ids: ['UC_A', 'UC_B'] },
  { name: 'Y', ids: ['UC_A', 'UC_Z'] },
  { name: 'W', ids: ['UC_C', 'UC_D', 'UC_A'] },
  { name: 'S', ids: ['UC_C'] },
]

describe('watchedUnits', () => {
  it('offers only groups whose every channel was watched at least once', () => {
    const w = watchedUnits(ds, units)
    expect(w.map((u) => u.name)).toEqual(expect.arrayContaining(['X', 'W']))
    expect(w.map((u) => u.name)).not.toContain('Y')
  })

  it('counts shorts too: the setting that hides them must not hide the group', () => {
    expect(watchedUnits(ds, units).find((u) => u.name === 'X')?.chs).toEqual([A, B])
  })

  it('needs at least 2 channels', () => {
    expect(watchedUnits(ds, units).map((u) => u.name)).not.toContain('S')
  })

  it('lists groups with more views first', () => {
    // X = A(2)+B(1) = 3、W = C(1)+D(1)+A(2) = 4
    expect(watchedUnits(ds, units).map((u) => u.name)).toEqual(['W', 'X'])
  })
})

describe('unitFor', () => {
  const w = watchedUnits(ds, units)
  it('names the group when the selection is exactly its members, in any order', () => {
    expect(unitFor([B, A], w)).toBe('X')
    expect(unitFor([A, C, D], w)).toBe('W')
  })
  it('is undefined for partial or mixed selections', () => {
    expect(unitFor([A], w)).toBeUndefined()
    expect(unitFor([A, B, C], w)).toBeUndefined()
  })
})
