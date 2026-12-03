import { describe, expect, it } from 'vitest'
import { GENRES, classifyGenres } from '../../../src/core/classify/genre'
import { AGENCIES, classifyAgencies } from '../../../src/core/classify/agency'
import { LANGS, titleLang } from '../../../src/core/classify/lang'
import type { Kind, RawRecord } from '../../../src/core/types'

const rec = (title: string | null, channelName = 'ch', kind: Kind = 0): RawRecord => ({
  tm: 0,
  kind,
  title,
  videoId: 'v',
  channelName,
  channelId: channelName,
})
const classifyOne = (title: string | null, ch = 'ch', kind: Kind = 0) => classifyGenres([rec(title, ch, kind)])[0]
const agencyOf = (ch: string, titles: string[]) =>
  classifyAgencies(titles.map((t) => rec(t, ch)), (r) => r.channelName!).get(ch) ?? -1

describe('classifyGenres', () => {
  it('classifies by title keywords', () => {
    expect(GENRES[classifyOne('【歌枠】久しぶりに歌う！')]).toBe('音楽')
    expect(GENRES[classifyOne('【ASMR】耳かき')]).toBe('ASMR')
    expect(GENRES[classifyOne('【にじさんじ切り抜き】名場面')]).toBe('切り抜き')
    expect(GENRES[classifyOne('【雑談】おはよう')]).toBe('配信・実況')
    expect(GENRES[classifyOne('上の台 ライブカメラ')]).toBe('ライブカメラ')
    expect(GENRES[classifyOne('かわいい #shorts')]).toBe('ショート')
    expect(GENRES[classifyOne(null)]).toBe('削除済み動画')
  })

  it('uses the kind for music', () => {
    expect(GENRES[classifyOne('なんでも', 'ch', 1)]).toBe('音楽')
  })
  it('detects shorts by the hashtag only', () => {
    expect(GENRES[classifyOne('猫 #Short')]).toBe('ショート')
    expect(GENRES[classifyOne('猫 ＃shorts かわいい')]).toBe('ショート')
    expect(GENRES[classifyOne('#shortcake の作り方')]).not.toBe('ショート')
  })

  it('does not treat agency names as a genre', () => {
    expect(GENRES[classifyOne('ホロライブの新衣装')]).not.toBe('配信・実況')
  })

  it('fills その他 from the channel majority', () => {
    const rs = [rec('【雑談】a', 'X'), rec('【雑談】b', 'X'), rec('【雑談】c', 'X'), rec('ふつうのタイトル', 'X')]
    expect(GENRES[classifyGenres(rs)[3]]).toBe('配信・実況')
  })
})

describe('classifyAgencies', () => {
  it('detects agencies from titles and channel names', () => {
    expect(agencyOf('兎田ぺこら', ['【#ホロライブ】…', '【hololive】…', '雑談'])).toBe(AGENCIES.indexOf('ホロライブ'))
    expect(agencyOf('にじさんじ公式', ['お知らせ'])).toBe(AGENCIES.indexOf('にじさんじ'))
  })
  it('excludes clip channels and indie streamers', () => {
    expect(agencyOf('ぺこら切り抜き', ['【ホロライブ切り抜き】…'])).toBe(-1)
    expect(agencyOf('個人勢さん', ['雑談', '歌枠'])).toBe(-1)
  })
})

describe('classifyAgencies after a rename', () => {
  it('matches the latest channel name, not the first one seen', () => {
    const recs = [rec('雑談', 'ほげ'), rec('歌枠', 'ほげ'), rec('お知らせ', 'ほげ【にじさんじ】')].map((r) => ({ ...r, channelId: 'UC1' }))
    expect(classifyAgencies(recs, (r) => r.channelId!).get('UC1')).toBe(AGENCIES.indexOf('にじさんじ'))
  })
})

describe('titleLang', () => {
  it('detects title language', () => {
    expect(LANGS[titleLang('こんにちは')]).toBe('日本語')
    expect(LANGS[titleLang('你好')]).toBe('中国語')
    expect(LANGS[titleLang('안녕')]).toBe('韓国語')
    expect(LANGS[titleLang('hello')]).toBe('英語')
    expect(LANGS[titleLang('1234')]).toBe('その他')
  })
})
