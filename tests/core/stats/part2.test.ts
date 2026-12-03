import { describe, expect, it } from 'vitest'
import { computeAll } from '../../../src/core/stats'
import { channelProfile } from '../../../src/core/stats/profile'
import { compareChannels } from '../../../src/core/stats/compare'
import { explorerRows } from '../../../src/core/stats/explorer'
import { chIndex, ctxOf, di, makeDataset, type Spec } from '../../helpers/makeDataset'

const pad = (n: number) => String(n).padStart(2, '0')
const specs: Spec[] = []
// A：2024/06/01〜06/05 に毎日 20 回 → 5 日で 100 回に達する
for (let k = 0; k < 100; k++) {
  const day = 1 + Math.floor(k / 20)
  const min = k % 20
  specs.push({ at: `2024-06-0${day} 10:${pad(min)}`, ch: 'A', v: `a${k % 5}`, title: `【雑談】おしゃべり${k % 5} #123 #テスト` })
}
// O：1 月に 60 回見たあとは見ていない
for (let k = 0; k < 60; k++) specs.push({ at: `2024-01-10 ${pad(10 + Math.floor(k / 60))}:${pad(k % 60)}`, ch: 'O', v: 'o', title: '【歌枠】うた🎤' })
// S：8 日に 1 回なので、「7 日で 10 回」には永遠に届かない
for (let k = 0; k < 12; k++) {
  const d = new Date(Date.UTC(2024, 1, 1 + k * 8))
  specs.push({ at: `${d.toISOString().slice(0, 10)} 12:00`, ch: 'S', v: 's', title: '定期配信' })
}
for (let k = 0; k < 3; k++) specs.push({ at: `2024-03-01 2${k}:00`, ch: '領国つかさ', v: `t${k}`, title: '【初配信】はじめまして' })

const ds = makeDataset(specs)
const ctx = ctxOf(ds)
const s = computeAll(ctx)
if ('empty' in s) throw new Error('unexpected empty')
const A = chIndex(ds, 'A')
const O = chIndex(ds, 'O')
const S = chIndex(ds, 'S')
const T = chIndex(ds, '領国つかさ')

describe('channel stats', () => {
  it('ranks channels', () => {
    expect(s.topCh.slice(0, 3)).toEqual([A, O, S])
  })
  it('measures 沼落ち speed from first view to the 100th', () => {
    expect(s.numa).toEqual([{ c: A, days: 5, from: di('2024-06-01'), to: di('2024-06-05') }])
  })
  it('lists channels not watched for ≥ 60 days after ≥ 50 views', () => {
    expect(s.gobu.map((o) => o.c)).toEqual([O])
  })
  it('counts months with at least one view', () => {
    expect(s.kaikin.find((o) => o.c === S)!.m).toBe(3) // 2/1〜4/29
    expect(s.mTot).toBe(5) // 1、2、3、4、6 月（5 月は記録なし）
  })
  it('picks the monthly champion', () => {
    expect(s.champ.find((o) => o.m === 2024 * 12 + 5)).toMatchObject({ c: A, n: 100 })
  })
})

describe('title stats', () => {
  it('counts 【】 per distinct video and ignores numeric hashtags', () => {
    expect(s.brackets[0]).toEqual(['雑談', 5])
    expect(s.tags.map((t) => t[0])).toContain('テスト')
    expect(s.tags.map((t) => t[0])).not.toContain('123')
    expect(s.emoji[0]).toEqual(['🎤', 60])
  })
})

describe('channelProfile', () => {
  it('finds the hook (10 views within 7 days) and the 100th view', () => {
    const p = channelProfile(ctx, A)!
    expect(p.hook).toBe(ctx.g.chRecs[A][9])
    expect(p.h100).toBe(ctx.g.chRecs[A][99])
    expect(p.total).toBe(100)
  })
  it('returns no hook for slow viewing', () => {
    expect(channelProfile(ctx, S)!.hook).toBeNull()
  })
  it('lists what was watched right before the first view (within 24h)', () => {
    const p = channelProfile(ctx, T)!
    expect(p.before).toEqual([])
  })
})

describe('compareChannels', () => {
  it('builds one panel per selected channel within the selected years', () => {
    const r = compareChannels(ctx, [A, O])
    expect(r.panels.map((p) => p.n)).toEqual([100, 60])
    expect(r.panels[0].days).toBe(5)
    expect(r.totalW).toBe(175)
  })
})

describe('explorerRows', () => {
  it('filters by partial channel name', () => {
    expect(explorerRows(ctx, 'つか', '', '', 'n', -1).map((r) => r.c)).toEqual([T])
  })
  it('sorts by total descending', () => {
    expect(explorerRows(ctx, '', '', '', 'n', -1).map((r) => r.c)).toEqual([A, O, S, T])
  })
})
