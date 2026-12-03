import { describe, expect, it } from 'vitest'
import { computeAll, type Stats } from '../../src/core/stats'
import { buildCardModel, shareText } from '../../src/components/share/cards'
import { chIndex, ctxOf, makeDataset, type Spec } from '../helpers/makeDataset'

// チャンネル 6 つ・2 年にまたがるデータで、Top5 の順位が決まるようにする
const specs: Spec[] = []
const plan: [string, number][] = [['A', 14], ['B', 11], ['C', 8], ['D', 6], ['E', 4], ['F', 2]]
plan.forEach(([ch, n], k) => {
  for (let i = 0; i < n; i++) specs.push({ at: `2024-0${1 + (i % 3)}-${String(1 + i).padStart(2, '0')} ${10 + k}:${String(i).padStart(2, '0')}`, ch, v: `${ch}${i}`, title: `ひみつのタイトル ${ch}${i}` })
})
specs.push({ at: '2025-02-01 21:00', ch: 'A', v: 'A99', title: 'ひみつのタイトル A99' })
const ds = makeDataset(specs)
const ctx = ctxOf(ds)
const stats = computeAll(ctx) as Stats

describe('buildCardModel', () => {
  it('never carries video titles', () => {
    for (const kind of ['year', 'top5', 'rhythm', 'encounter'] as const) {
      const json = JSON.stringify(buildCardModel(kind, stats, ctx, { hideNames: false }))
      expect(json).not.toMatch(/title/i)
      expect(json).not.toContain('ひみつのタイトル')
    }
  })

  it('replaces channel names with numbered placeholders when hideNames', () => {
    const m = buildCardModel('top5', stats, ctx, { hideNames: true })
    expect(m.rows.map((r) => r.label)).toEqual(['チャンネル①', 'チャンネル②', 'チャンネル③', 'チャンネル④', 'チャンネル⑤'])
    expect(JSON.stringify(m)).not.toMatch(/"[A-F]"/)
    const e = buildCardModel('encounter', stats, ctx, { hideNames: true, channel: chIndex(ds, 'B') })
    expect(e.subject).toBe('チャンネル①')
  })

  it('shows real names in rank order otherwise', () => {
    const m = buildCardModel('top5', stats, ctx, { hideNames: false })
    expect(m.rows.map((r) => [r.label, r.n])).toEqual([['A', 15], ['B', 11], ['C', 8], ['D', 6], ['E', 4]])
  })

  it('keeps dates at month precision and drops clock times', () => {
    for (const kind of ['year', 'top5', 'rhythm', 'encounter'] as const) {
      const json = JSON.stringify(buildCardModel(kind, stats, ctx, { hideNames: false }))
      expect(json).not.toMatch(/\d{1,2}:\d{2}/)
      expect(json).not.toMatch(/\d{4}\/\d{2}\/\d{2}|\d{4}年\d{1,2}月\d{1,2}日/)
    }
    expect(buildCardModel('year', stats, ctx, { hideNames: false }).period).toBe('2024年1月〜2025年2月')
  })

  it('encounter card defaults to the top channel and reports month-level facts', () => {
    const e = buildCardModel('encounter', stats, ctx, { hideNames: false })
    expect(e.subject).toBe('A')
    const f = Object.fromEntries(e.facts.map((x) => [x.k, x.v]))
    expect(f['初めて見た月']).toBe('2024年1月')
    expect(f['累計']).toBe('15')
  })

  it('encounter card labels the whole record range, since its facts are all-time', () => {
    const c25 = ctxOf(ds, { years: new Set([2025]) })
    const s25 = computeAll(c25) as Stats
    expect(buildCardModel('year', s25, c25, { hideNames: false }).period).toBe('2025年1月〜2025年2月')
    expect(buildCardModel('encounter', s25, c25, { hideNames: false }).period).toBe('2024年1月〜2025年2月')
  })

  it('rhythm card carries the 7×24 matrix', () => {
    const m = buildCardModel('rhythm', stats, ctx, { hideNames: false })
    expect(m.heat?.length).toBe(7)
    expect(m.heat?.[0].length).toBe(24)
  })
})

describe('shareText', () => {
  it('builds the neutral X post text', () => {
    expect(shareText('2024年', 'https://example.com/')).toBe('2024年の YouTube 視聴履歴を分析しました #視聴履歴分析 https://example.com/')
  })
})
