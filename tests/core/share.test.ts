import { describe, expect, it } from 'vitest'
import { computeAll, type Stats } from '../../src/core/stats'
import { PICK_RANGE, buildCardModel, shareText } from '../../src/components/share/cards'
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

describe('buildCardModel: 集計の条件（basis）', () => {
  // 数字だけ見た人が「全部の履歴」と誤解しないよう、除いたものと絞り込みをカードに書く
  const sB = chIndex(ds, 'B')
  const sC = chIndex(ds, 'C')
  const basis = (kind: 'year' | 'encounter', f?: Parameters<typeof ctxOf>[1], scope?: Parameters<typeof ctxOf>[2]) => {
    const c = ctxOf(ds, f, scope)
    return buildCardModel(kind, computeAll(c) as Stats, c, { hideNames: false }).basis
  }

  it('is absent when everything is counted', () => {
    expect(basis('year')).toBeUndefined()
    expect(basis('year', undefined, { shorts: true, minViews: 0 })).toBeUndefined()
  })

  it('names what the scope excludes', () => {
    expect(basis('year', undefined, { shorts: false, minViews: 10 })).toBe('ショートと視聴 10 回未満のチャンネルを除いて集計')
    expect(basis('year', undefined, { shorts: true, minViews: 5 })).toBe('視聴 5 回未満のチャンネルを除いて集計')
    expect(basis('year', undefined, { shorts: false, minViews: 0 })).toBe('ショートを除いて集計')
  })

  it('says when only the selected channels are counted', () => {
    const only = { sel: [sB, sC], filterOnly: true }
    expect(basis('year', only)).toBe('選んだ 2 チャンネルだけで集計')
    expect(basis('year', only, { shorts: false, minViews: 3 })).toBe('選んだ 2 チャンネルだけで集計（ショートと視聴 3 回未満のチャンネルは除く）')
    // 選んでいても「選んだチャンネルだけで集計」がオフなら全体の集計
    expect(basis('year', { sel: [sB], filterOnly: false })).toBeUndefined()
  })

  it('encounter card ignores the channel filter (its facts are all-time) but keeps the scope', () => {
    expect(basis('encounter', { sel: [sB, sC], filterOnly: true })).toBeUndefined()
    expect(basis('encounter', { sel: [sB, sC], filterOnly: true }, { shorts: false, minViews: 0 })).toBe('ショートを除いて集計')
  })
})

describe('buildCardModel: compare（選んだチャンネルを並べる）', () => {
  const [A, B] = [chIndex(ds, 'A'), chIndex(ds, 'B')]
  it('makes one column per channel with period facts', () => {
    const m = buildCardModel('compare', stats, ctx, { hideNames: false, channels: [A, B] })
    expect(m.cols?.map((c) => c.label)).toEqual(['A', 'B'])
    const f = Object.fromEntries(m.cols![0].facts.map((x) => [x.k, x.v + (x.u ?? '')]))
    expect(f['視聴回数']).toBe('15回')
    expect(f['いちばん見た月']).toBe('2024年1月')
    expect(Object.keys(f)).toEqual(['視聴回数', '見た日数', '見た動画', 'よく見る時間帯', 'いちばん見た月'])
  })
  it('hides names and carries no titles', () => {
    const m = buildCardModel('compare', stats, ctx, { hideNames: true, channels: [A, B] })
    expect(m.cols?.map((c) => c.label)).toEqual(['チャンネル①', 'チャンネル②'])
    expect(JSON.stringify(m)).not.toContain('ひみつのタイトル')
  })
  it('gives every column its own color even when other channels are selected on the page', () => {
    const c = ctxOf(ds, { sel: [chIndex(ds, 'F')], slot: new Map([[chIndex(ds, 'F'), '--s1']]) })
    const m = buildCardModel('compare', computeAll(c) as Stats, c, { hideNames: false, channels: [A, B, chIndex(ds, 'F')] })
    const colors = m.cols!.map((x) => x.color)
    expect(new Set(colors).size).toBe(3)
    expect(colors).not.toContain('--other')
    // ページで選んでいるチャンネルはページと同じ色
    expect(colors[2]).toBe('--s1')
  })
  it('counts only the chosen years', () => {
    const c25 = ctxOf(ds, { years: new Set([2025]) })
    const m = buildCardModel('compare', computeAll(c25) as Stats, c25, { hideNames: false, channels: [A, B] })
    expect(m.cols!.map((c) => c.facts[0].v)).toEqual(['1', '0'])
  })
})

describe('buildCardModel: ranking（選んだ中の Top 10）', () => {
  const ix = (...ns: string[]) => ns.map((n) => chIndex(ds, n))
  it('ranks only the chosen channels by views in the period', () => {
    const m = buildCardModel('ranking', stats, ctx, { hideNames: false, channels: ix('F', 'B', 'D', 'A') })
    expect(m.rows.map((r) => [r.label, r.n])).toEqual([['A', 15], ['B', 11], ['D', 6], ['F', 2]])
    expect(m.subject).toBe('選んだ 4 チャンネルの中で')
  })
  it('names the group when one is given', () => {
    const m = buildCardModel('ranking', stats, ctx, { hideNames: true, channels: ix('A', 'B'), unit: 'すぺしゃりて' })
    expect(m.subject).toBe('すぺしゃりて 2 チャンネルの中で')
    expect(m.rows.map((r) => r.label)).toEqual(['チャンネル①', 'チャンネル②'])
  })
  it('is not narrowed by「選んだチャンネルだけで集計」', () => {
    const c = ctxOf(ds, { sel: [chIndex(ds, 'A')], filterOnly: true })
    const m = buildCardModel('ranking', computeAll(c) as Stats, c, { hideNames: false, channels: ix('B', 'C') })
    expect(m.rows.map((r) => r.n)).toEqual([11, 8])
  })
  it('keeps at most 10 rows', () => {
    const many = Array.from({ length: 12 }, (_, k) => ({ at: `2024-03-${String(k + 1).padStart(2, '0')} 10:00`, ch: `M${k}`, v: `m${k}` }))
    const ds2 = makeDataset(many)
    const c2 = ctxOf(ds2)
    const m = buildCardModel('ranking', computeAll(c2) as Stats, c2, { hideNames: false, channels: ds2.channels.map((_, i) => i) })
    expect(m.rows.length).toBe(10)
  })
})

describe('buildCardModel: replays（選んだチャンネルのよく見返した動画）', () => {
  // P の p1 を 5 回・p2 を 3 回・p3 を 1 回、Q の q1 を 4 回、R の r1 を 6 回（R は選ばない）
  const rs: Spec[] = []
  const add = (ch: string, v: string, n: number, title: string | undefined = `${v} の歌`) => {
    for (let i = 0; i < n; i++) rs.push({ at: `2024-05-${String(rs.length + 1).padStart(2, '0')} 21:00`, ch, v, title })
  }
  add('P', 'p1', 5)
  add('P', 'p2', 3)
  add('P', 'p3', 1)
  add('Q', 'q1', 4)
  add('R', 'r1', 6)
  const dsR = makeDataset(rs)
  const cR = ctxOf(dsR)
  const sR = computeAll(cR) as Stats
  const [P, Q] = ['P', 'Q'].map((n) => chIndex(dsR, n))

  it('lists the chosen channels’ videos watched 2+ times, most first, with the channel', () => {
    const m = buildCardModel('replays', sR, cR, { hideNames: false, channels: [P, Q] })
    expect(m.rows.map((r) => [r.label, r.n, r.sub])).toEqual([
      ['p1 の歌', 5, 'P'],
      ['q1 の歌', 4, 'Q'],
      ['p2 の歌', 3, 'P'],
    ])
    expect(m.heading).toBe('よく見返した動画 Top 3')
    expect(m.subject).toBe('選んだ 2 チャンネルの中で')
    // 同じチャンネルの動画は同じ色、チャンネルが違えば別の色
    expect(m.rows[0].color).toBe(m.rows[2].color)
    expect(m.rows[0].color).not.toBe(m.rows[1].color)
  })

  it('names the channel when only one is chosen', () => {
    expect(buildCardModel('replays', sR, cR, { hideNames: false, channels: [P] }).subject).toBe('P')
  })

  it('hides titles as well as channel names when hideNames, since titles give the channel away', () => {
    const m = buildCardModel('replays', sR, cR, { hideNames: true, channels: [P, Q] })
    expect(m.rows.map((r) => [r.label, r.sub])).toEqual([
      ['動画①', 'チャンネル①'],
      ['動画②', 'チャンネル②'],
      ['動画③', 'チャンネル①'],
    ])
    expect(JSON.stringify(m)).not.toContain('の歌')
  })

  it('skips videos without a title (deleted) and keeps at most 10 rows', () => {
    const many: Spec[] = []
    for (let k = 0; k < 12; k++) for (let i = 0; i < 2; i++) many.push({ at: `2024-06-${String(k + 1).padStart(2, '0')} 1${i}:00`, ch: 'S', v: `s${k}`, title: k === 0 ? null : `s${k}` })
    const d2 = makeDataset(many)
    const c2 = ctxOf(d2)
    const m = buildCardModel('replays', computeAll(c2) as Stats, c2, { hideNames: false, channels: [chIndex(d2, 'S')] })
    expect(m.rows.length).toBe(10)
    expect(m.rows.map((r) => r.label)).not.toContain('s0')
  })

  it('keeps clock times and dates out', () => {
    const json = JSON.stringify(buildCardModel('replays', sR, cR, { hideNames: false, channels: [P, Q] }))
    expect(json).not.toMatch(/\d{1,2}:\d{2}/)
  })

  describe('replaysBy（チャンネルごとに並べる）', () => {
    it('gives each chosen channel its own column with its videos watched 2+ times, in pick order', () => {
      const m = buildCardModel('replaysBy', sR, cR, { hideNames: false, channels: [Q, P] })
      expect(m.cols?.map((c) => [c.label, c.rows?.map((r) => [r.label, r.n])])).toEqual([
        ['Q', [['q1 の歌', 4]]],
        ['P', [['p1 の歌', 5], ['p2 の歌', 3]]],
      ])
      expect(m.cols?.[0].color).not.toBe(m.cols?.[1].color)
      expect(m.heading).toBe('よく見返した動画')
      expect(m.subject).toBe('チャンネルごとの Top 5')
      expect(m.rows).toEqual([])
    })

    it('keeps at most 5 videos per channel', () => {
      const many: Spec[] = []
      for (let k = 0; k < 7; k++) for (let i = 0; i < 2 + k; i++) many.push({ at: `2024-07-${String(k + 1).padStart(2, '0')} ${10 + i}:00`, ch: 'S', v: `s${k}`, title: `s${k}` })
      many.push({ at: '2024-08-01 10:00', ch: 'T', v: 't0' }, { at: '2024-08-02 10:00', ch: 'T', v: 't0' })
      const d2 = makeDataset(many)
      const c2 = ctxOf(d2)
      const m = buildCardModel('replaysBy', computeAll(c2) as Stats, c2, { hideNames: false, channels: [chIndex(d2, 'S'), chIndex(d2, 'T')] })
      expect(m.cols?.[0].rows?.map((r) => r.label)).toEqual(['s6', 's5', 's4', 's3', 's2'])
    })

    it('hides channel names and titles when hideNames', () => {
      const m = buildCardModel('replaysBy', sR, cR, { hideNames: true, channels: [P, Q] })
      expect(m.cols?.map((c) => c.label)).toEqual(['チャンネル①', 'チャンネル②'])
      expect(m.cols?.flatMap((c) => c.rows?.map((r) => r.label))).toEqual(['動画①', '動画②', '動画③'])
      expect(JSON.stringify(m)).not.toContain('の歌')
    })

    it('allows 2 to 3 channels, the width that keeps two-line titles readable', () => {
      expect(PICK_RANGE.replaysBy).toEqual({ min: 2, max: 3 })
    })
  })
})

describe('shareText', () => {
  it('builds the neutral X post text', () => {
    expect(shareText('2024年', 'https://example.com/')).toBe('2024年の YouTube 視聴履歴を分析しました #視聴履歴分析 https://example.com/')
  })
})
