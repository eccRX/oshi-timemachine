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

  // 広告の記録：caption に「Products」「Why is this here?」以外の段（Details: From Google Ads）が加わる。
  // 普通の視聴の caption はこの 2 段だけ（実ファイル ja／en の全件で確認）。見出しの文言は言語で変わるので段の数で判定する
  const card = (body: string, caption: string) =>
    `<div class="outer-cell mdl-cell mdl-cell--12-col mdl-shadow--2dp"><div class="mdl-grid"><div class="header-cell mdl-cell mdl-cell--12-col"><p class="mdl-typography--title">YouTube<br></p></div><div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">${body}</div><div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1 mdl-typography--text-right"></div><div class="content-cell mdl-cell mdl-cell--12-col mdl-typography--caption">${caption}</div></div></div>`
  const why = '<b>Why is this here?</b><br>&emsp;This activity was saved to your Google Account because the following settings were on:&nbsp;YouTube watch history.&nbsp;You can control these settings &nbsp;<a href="https://myaccount.google.com/activitycontrols">here</a>.'
  const products = '<b>Products:</b><br>&emsp;YouTube<br>'

  it('skips ad records (captions with an extra Details section) in any language', () => {
    const view = card(
      'Watched&nbsp;<a href="https://www.youtube.com/watch?v=VVVVVVVVVV1">Real</a><br><a href="https://www.youtube.com/channel/UCxxxxxxxxxxxxxxxxxxxxx1">ch</a><br>Oct 27, 2026, 6:27:38 PM CDT<br>',
      products + why,
    )
    const ad = (label: string) =>
      card(
        'Watched&nbsp;<a href="https://www.youtube.com/watch?v=ADADADADAD1">Ad</a><br>Watched at 12:12 AM<br>Oct 27, 2026, 7:12:45 PM CDT<br>',
        `${products}<b>${label}</b><br>&emsp;From Google Ads<br>${why}`,
      )
    const r = parseTakeoutHtml(`<div class="mdl-grid">${ad('Details:')}${view}${ad('詳細:')}${view}</div>`)
    expect(r.records.map((x) => x.videoId)).toEqual(['VVVVVVVVVV1', 'VVVVVVVVVV1'])
    expect(r.skipped.ads).toBe(2)
    expect(r.failed.count).toBe(0)
  })

  it('keeps records whose caption has fewer sections', () => {
    const r = parseTakeoutHtml(card('<a href="https://www.youtube.com/watch?v=VVVVVVVVVV1">x</a><br>Oct 27, 2026, 6:27:38 PM CDT<br>', products))
    expect(r.records).toHaveLength(1)
    expect(r.skipped.ads).toBe(0)
    for (const loc of ['zh-TW', 'ja', 'en'] as const) expect(parseTakeoutHtml(read(`history-${loc}.html`)).skipped.ads).toBe(0)
  })

  it('decodes numeric entities', () => {
    const html = read('history-zh-TW.html').replace('&amp;', '&#39;&#x2764;')
    expect(parseTakeoutHtml(html).records[0].title).toBe("【雑談】おしゃべり '❤ 歌枠")
  })
})
