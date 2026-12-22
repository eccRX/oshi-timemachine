import { describe, expect, it } from 'vitest'
import { buildDataset } from '../../src/core/dataset'
import { GENRES } from '../../src/core/classify/genre'
import type { ParseResult, RawRecord } from '../../src/core/types'

let t = 0
const rec = (o: Partial<RawRecord>): RawRecord => ({
  tm: t++,
  kind: 0,
  title: 'タイトル',
  videoId: 'AAAAAAAAAA1',
  channelName: 'ch',
  channelId: 'UC0',
  ...o,
})
const pr = (records: RawRecord[]): ParseResult => ({
  records,
  dateFormat: 'ja',
  tzLabel: 'JST',
  skipped: { noLink: 0 },
  failed: { count: 0, samples: [] },
})

describe('buildDataset', () => {
  it("keeps titles up to YouTube's 100-character limit intact", () => {
    const title = 'あ'.repeat(91) + '領国つかさ切り抜き'
    expect(title.length).toBe(100)
    const ds = buildDataset(pr([rec({ title })]), 'html', 't')
    expect(ds.videos[0].title).toBe(title)
  })

  it('merges renamed channels by id and keeps the latest name', () => {
    const ds = buildDataset(pr([rec({ channelId: 'UC1', channelName: '旧名' }), rec({ channelId: 'UC1', channelName: '新名' })]), 'html', 'x')
    expect(ds.channels).toHaveLength(1)
    expect(ds.channels[0].name).toBe('新名')
    expect([...ds.c]).toEqual([0, 0])
  })

  it('truncates titles longer than 100 chars, plus an ellipsis', () => {
    expect(buildDataset(pr([rec({ title: 'あ'.repeat(120) })]), 'html', 'x').videos[0].title).toHaveLength(101)
  })

  it('keeps the latest non-null title of a video', () => {
    const ds = buildDataset(pr([rec({ title: '古い' }), rec({ title: '新しい' }), rec({ title: null })]), 'html', 'x')
    expect(ds.videos).toHaveLength(1)
    expect(ds.videos[0].title).toBe('新しい')
  })

  it('keeps videos without an id and records meta', () => {
    const ds = buildDataset(pr([rec({ videoId: null, title: null })]), 'json', 'w.json')
    expect([...ds.v]).toEqual([-1])
    expect(GENRES[ds.g[0]]).toBe('削除済み動画')
    expect(ds.meta).toMatchObject({ source: 'json', fileName: 'w.json', tzLabel: 'JST', skipped: { noLink: 0, posts: 0, ads: 0 } })
  })

  it('carries the ad count into meta (it used to be dropped here)', () => {
    const ds = buildDataset({ ...pr([rec({})]), skipped: { noLink: 1, ads: 3 } }, 'html', 'x')
    expect(ds.meta.skipped).toEqual({ noLink: 1, posts: 0, ads: 3 })
  })

  it('falls back to the channel name as key when there is no id', () => {
    const ds = buildDataset(pr([rec({ channelId: null, channelName: 'A' }), rec({ channelId: null, channelName: 'B' })]), 'html', 'x')
    expect(ds.channels.map((c) => c.name)).toEqual(['A', 'B'])
  })
})
