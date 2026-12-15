import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseTakeoutJson } from '../../../src/core/parse/json'
import { detectFormat } from '../../../src/core/parse/detect'

const text = readFileSync(new URL('../../fixtures/history.json', import.meta.url), 'utf8')

describe('parseTakeoutJson', () => {
  it('converts UTC to local wall-clock minutes and sorts ascending', () => {
    const r = parseTakeoutJson(text, () => 540)
    expect(r.records[0].tm).toBe(Date.UTC(2024, 0, 1, 9, 0) / 60000)
    expect(r.records.every((x, i, a) => i === 0 || a[i - 1].tm <= x.tm)).toBe(true)
    expect(r.dateFormat).toBe('iso')
    expect(r.skipped.noLink).toBe(1)
  })

  it('applies each record’s own offset (DST)', () => {
    const r = parseTakeoutJson(text, (ms) => (ms < Date.UTC(2024, 2, 31, 1) ? 60 : 120))
    expect(r.records.at(-1)!.tm - Date.parse('2024-04-01T10:00:00.000Z') / 60000).toBe(120)
    expect(r.records[0].tm - Date.parse('2024-01-01T00:00:00.000Z') / 60000).toBe(60)
  })

  it('classifies kinds by URL and strips verbs in several locales', () => {
    const r = parseTakeoutJson(text, () => 0)
    expect(r.records.map((x) => x.kind)).toEqual([0, 0, 1, 2, 0, 0])
    expect(r.records.map((x) => x.title)).toEqual([
      '【雑談】おしゃべり',
      null,
      'テスト曲',
      'お知らせ',
      '【ASMR】ささやき',
      '【歌枠】春のうた',
    ])
    expect(r.records[0]).toMatchObject({ videoId: 'AAAAAAAAAA1', channelId: 'UCxxxxxxxxxxxxxxxxxxxxx1', channelName: 'テスト配信者 / Test Streamer' })
    expect(r.records[1]).toMatchObject({ videoId: 'AAAAAAAAAA2', channelId: null })
  })

  it('normalizes whitespace in titles and channel names like the HTML parser does', () => {
    const item = {
      header: 'YouTube',
      title: 'Watched 日常系の\n切り抜き ',
      titleUrl: 'https://www.youtube.com/watch?v=AAAAAAAAAA9',
      subtitles: [{ name: ' Test Channel ', url: 'https://www.youtube.com/channel/UCxxxxxxxxxxxxxxxxxxxxx9' }],
      time: '2024-01-01T00:00:00.000Z',
    }
    const r = parseTakeoutJson(JSON.stringify([item]), () => 0)
    expect(r.records[0].title).toBe('日常系の 切り抜き')
    expect(r.records[0].channelName).toBe('Test Channel')
  })

  it('rejects JSON that is not a Takeout history array', () => {
    expect(() => parseTakeoutJson('{"a":1}', () => 0)).toThrow(expect.objectContaining({ code: 'notTakeout' }))
    expect(() => parseTakeoutJson('[{"a":1}]', () => 0)).toThrow(expect.objectContaining({ code: 'notTakeout' }))
  })
})

describe('detectFormat', () => {
  it('detects by the first bytes', () => {
    expect(detectFormat('﻿  [{"header"')).toBe('json')
    expect(detectFormat('<!DOCTYPE html><html')).toBe('html')
    expect(detectFormat('PK\x03\x04')).toBeNull()
  })

  it('skips ad records (items with details) instead of counting them as views', () => {
    const ad = {
      header: 'YouTube',
      title: 'Watched Some Ad',
      titleUrl: 'https://www.youtube.com/watch?v=ADADADADAD1',
      time: '2024-05-01T00:00:00.000Z',
      details: [{ name: 'From Google Ads' }],
    }
    const view = { ...ad, title: 'Watched Real Video', titleUrl: 'https://www.youtube.com/watch?v=VVVVVVVVVV1', details: undefined }
    const r = parseTakeoutJson(JSON.stringify([ad, ad, view]), () => 0)
    expect(r.records.map((x) => x.videoId)).toEqual(['VVVVVVVVVV1'])
    expect(r.skipped.ads).toBe(2)
  })
})
