// 本人の実際のファイル（repo には含まれない）。ファイルがなければまとめて skip する。
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { loadFile } from '../../src/core/load'
import type { Dataset } from '../../src/core/types'
import { buildGlobalIndex, derive } from '../../src/core/derive'
import { computeAll } from '../../src/core/stats'
import { makeCtx } from '../../src/core/stats/select'
import { clipGateway } from '../../src/core/stats/clipGateway'
import { succession } from '../../src/core/stats/succession'

// 旧サイトとの比較に使う watch-history.html：パスは環境変数 OSHI_REAL_HISTORY で指定し、なければ skip
const LEGACY = process.env.OSHI_REAL_HISTORY ?? ''
const JA = 'Takeout/YouTube と YouTube Music/履歴/watch-history.html'
const EN = 'Takeout/YouTube and YouTube Music/history/watch-history.html'

const load = async (path: string) => {
  const t0 = performance.now()
  const ds = await loadFile(new Blob([readFileSync(path)]), path)
  console.log(`${path}: ${ds.tm.length} records in ${Math.round(performance.now() - t0)}ms`)
  return ds
}
const watchCount = (ds: Dataset) => [...ds.k].filter((k) => k !== 2).length

// 件数などの期待値は個人のデータなので repo に入れず、手元の expected.local.json（gitignore 済み）から読む。なければ件数の確認だけ飛ばす
interface Counts {
  records: number
  noLink: number
  watches: number
  videos?: number
  channels?: number
  /** 広告の記録（集計しない）。誤判定がないことの確認にもなる */
  ads?: number
}
const EXPECT_PATH = 'tests/real/expected.local.json'
const EXPECT: { legacy?: Counts; fresh?: Counts } = existsSync(EXPECT_PATH) ? JSON.parse(readFileSync(EXPECT_PATH, 'utf8')) : {}
const expectCounts = (ds: Dataset, e: Counts) => {
  expect(ds.tm.length).toBe(e.records)
  expect(ds.meta.skipped.noLink).toBe(e.noLink)
  expect(watchCount(ds)).toBe(e.watches)
  if (e.videos !== undefined) expect(ds.videos.length).toBe(e.videos)
  if (e.channels !== undefined) expect(ds.channels.length).toBe(e.channels)
  if (e.ads !== undefined) expect(ds.meta.skipped.ads).toBe(e.ads)
}

describe.skipIf(!existsSync(LEGACY) || !EXPECT.legacy)('legacy zh-TW export (old site data)', () => {
  it('matches the legacy counts', async () => {
    const ds = await load(LEGACY)
    expect(ds.meta.dateFormat).toBe('zh-TW')
    expect(ds.meta.failed.count).toBe(0)
    // チャンネル数は旧サイトより多くなる：旧サイトは名前を key にしていたが、ここでは同名でも ID が違えば別のチャンネルとして数える
    expectCounts(ds, EXPECT.legacy!)
  })
})

describe.skipIf(!existsSync(LEGACY))('stats performance on real data', () => {
  it('computes all stats for the whole period quickly', async () => {
    const ds = await load(LEGACY)
    const d = derive(ds)
    const g = buildGlobalIndex(ds, d)
    const f = { years: new Set(d.years), sel: [], slot: new Map(), filterOnly: false }
    computeAll(makeCtx(ds, d, g, f)) // warm-up
    const t0 = performance.now()
    const s = computeAll(makeCtx(ds, d, g, f))
    const ms = performance.now() - t0
    console.log(`computeAll (all years): ${ms.toFixed(1)}ms`)
    expect('empty' in s).toBe(false)
    expect(ms).toBeLessThan(150)
  })
})

describe.skipIf(!existsSync(LEGACY))('new features on real data (printed for manual review)', () => {
  it('prints clip gateways and oshi succession', async () => {
    const ds = await load(LEGACY)
    const d = derive(ds)
    const g = buildGlobalIndex(ds, d)
    const ctx = makeCtx(ds, d, g, { years: new Set(d.years), sel: [], slot: new Map(), filterOnly: false })
    const t0 = performance.now()
    const gw = clipGateway(ctx)
    console.log(`clipGateway: ${gw.length} hits in ${(performance.now() - t0).toFixed(0)}ms`)
    for (const x of gw.slice(0, 10)) {
      console.log(`  ${ds.channels[x.c].name} ← ${ds.channels[x.clipC]?.name}「${ds.videos[ds.v[x.clipI]].title}」(${x.gapDays}日前)`)
    }
    for (const r of succession(ctx, 'quarter')) {
      console.log(`  ${Math.floor(r.from / 4)}Q${(r.from % 4) + 1}–${Math.floor(r.to / 4)}Q${(r.to % 4) + 1} ${ds.channels[r.c].name} ${r.n} (${(r.share * 100).toFixed(0)}%)`)
    }
    expect(gw.length).toBeGreaterThan(0)
  })
})

describe.skipIf(!existsSync(JA) || !existsSync(EN))('fresh ja / en exports', () => {
  it('parse to identical datasets', async () => {
    const ja = await load(JA)
    const en = await load(EN)
    expect(ja.meta.dateFormat).toBe('ja')
    expect(en.meta.dateFormat).toBe('en')
    for (const ds of [ja, en]) {
      expect(ds.meta.failed.count).toBe(0)
      if (EXPECT.fresh) expectCounts(ds, EXPECT.fresh)
    }
    expect([...ja.tm]).toEqual([...en.tm])
    expect(ja.videos.map((v) => v.id)).toEqual(en.videos.map((v) => v.id))
    expect(ja.channels.map((c) => c.id)).toEqual(en.channels.map((c) => c.id))
  })
})

const JSON_ZH = 'Takeout/YouTube 和 YouTube Music/觀看記錄/watch-history.json'

describe.skipIf(!existsSync(JA) || !existsSync(JSON_ZH))('zh-TW JSON export vs ja HTML export', () => {
  it('matches the HTML export record for record', async () => {
    const ja = await load(JA)
    const js = await load(JSON_ZH)
    expect(js.meta.dateFormat).toBe('iso')
    expect(js.tm.length).toBe(ja.tm.length)
    expect(js.meta.skipped.noLink).toBe(ja.meta.skipped.noLink)
    expect(js.meta.skipped.ads).toBe(ja.meta.skipped.ads)
    expect(watchCount(js)).toBe(watchCount(ja))
    // JSON は UTC、HTML は現地時刻：このマシンのタイムゾーンで換算すれば 1 件ずつ一致するはず
    expect([...js.tm]).toEqual([...ja.tm])
    expect([...js.k]).toEqual([...ja.k])
    expect(js.videos.map((v) => v.id)).toEqual(ja.videos.map((v) => v.id))
    expect(js.channels.map((c) => c.id)).toEqual(ja.channels.map((c) => c.id))
    expect(js.videos.map((v) => v.title)).toEqual(ja.videos.map((v) => v.title))
  })
})
