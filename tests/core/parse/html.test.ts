import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseTakeoutHtml } from '../../../src/core/parse/html'

const read = (name: string) => readFileSync(new URL(`../../fixtures/${name}`, import.meta.url), 'utf8')
const cellWithDate = (date: string) =>
  `<div class="mdl-grid"><div class="outer-cell mdl-cell"><div class="mdl-grid"><div class="header-cell"><p class="mdl-typography--title">YouTube<br></p></div><div class="content-cell mdl-typography--body-1"><a href="https://www.youtube.com/watch?v=AAAAAAAAAA1">t</a><br>${date}<br></div></div></div>`

describe('parseTakeoutHtml', () => {
  for (const loc of ['zh-TW', 'ja', 'en'] as const) {
    it(`parses the ${loc} fixture without relying on verbs`, () => {
      const r = parseTakeoutHtml(read(`history-${loc}.html`))
      expect(r.records.map((x) => x.kind)).toEqual([0, 0, 1, 2])
      expect(r.records[0]).toMatchObject({
        videoId: 'AAAAAAAAAA1',
        channelId: 'UCxxxxxxxxxxxxxxxxxxxxx1',
        channelName: 'テスト配信者 / Test Streamer',
        title: '【雑談】おしゃべり & 歌枠',
      })
      expect(r.records[1]).toMatchObject({ videoId: 'AAAAAAAAAA2', title: null, channelId: null })
      expect(r.records[3].title).toBe('お知らせ投稿テスト 2行目')
      expect(r.skipped.noLink).toBe(2)
      expect(r.failed.count).toBe(0)
      expect(r.dateFormat).toBe(loc)
      expect(r.records.every((x, i, a) => i === 0 || a[i - 1].tm <= x.tm)).toBe(true)
    })
  }

  it('reports the timezone label', () => {
    expect(parseTakeoutHtml(read('history-zh-TW.html')).tzLabel).toBe('CST')
    expect(parseTakeoutHtml(read('history-ja.html')).tzLabel).toBe('JST')
  })

  it('rejects files that are not Takeout history', () => {
    expect(() => parseTakeoutHtml('<html>hello</html>')).toThrow(expect.objectContaining({ code: 'notTakeout' }))
  })

  it('rejects unsupported date locales with samples', () => {
    expect(() => parseTakeoutHtml(cellWithDate('2024. 12. 2. 오후 7:27:13 KST'))).toThrow(
      expect.objectContaining({ code: 'unknownDateFormat', samples: [expect.stringContaining('KST')] }),
    )
  })

  it('decodes entities into plain text that may contain markup characters', () => {
    const html = read('history-zh-TW.html').replace('&amp;', '&lt;img src=x&gt;')
    expect(parseTakeoutHtml(html).records.some((x) => x.title?.includes('<img src=x>'))).toBe(true)
  })

  it('parses English dates whose AM/PM space is written as an HTML entity', () => {
    for (const sp of ['&#8239;', '&nbsp;', '&#x202F;']) {
      const r = parseTakeoutHtml(cellWithDate(`Dec 2, 2024, 7:27:13${sp}PM JST`))
      expect(r.dateFormat).toBe('en')
      expect(r.records).toHaveLength(1)
    }
  })

  it('decodes numeric entities', () => {
    const html = read('history-zh-TW.html').replace('&amp;', '&#39;&#x2764;')
    expect(parseTakeoutHtml(html).records[0].title).toBe("【雑談】おしゃべり '❤ 歌枠")
  })
})
