import { describe, expect, it } from 'vitest'
import { extractHistoryTgz } from '../../../src/core/parse/tgz'
import { makeTgz } from '../../helpers/tar'

const blob = (z: Uint8Array) => new Blob([z as Uint8Array<ArrayBuffer>])
// UTF-8 で 100 バイトを超えるパス（Takeout の日本語フォルダ名）
const LONG = 'Takeout/YouTube と YouTube Music/履歴/' + 'サブフォルダ/'.repeat(4) + 'watch-history.html'
const noise = 'x'.repeat(5000)

describe('extractHistoryTgz', () => {
  it('finds watch-history.html among other entries', async () => {
    const z = makeTgz([
      { name: 'Takeout/動画/a.mp4', data: noise },
      { name: 'Takeout/YouTube/watch-history.html', data: '<html>ok 日本語</html>' },
    ])
    expect(await extractHistoryTgz(blob(z))).toEqual({ name: 'Takeout/YouTube/watch-history.html', text: '<html>ok 日本語</html>' })
  })

  for (const longName of ['ustar', 'gnu', 'pax'] as const) {
    it(`reads long paths written as ${longName}`, async () => {
      const z = makeTgz([{ name: 'a.txt', data: noise }, { name: LONG, data: '[]', longName }])
      expect(await extractHistoryTgz(blob(z))).toEqual({ name: LONG, text: '[]' })
    })
  }

  it('skips entries whose size is base-256 encoded (files over 8 GB)', async () => {
    const z = makeTgz([
      { name: 'big.mp4', data: noise, base256: true },
      { name: 'w/watch-history.json', data: '[1]' },
    ])
    expect((await extractHistoryTgz(blob(z))).text).toBe('[1]')
  })

  it('rejects archives without a history file', async () => {
    await expect(extractHistoryTgz(blob(makeTgz([{ name: 'a.txt', data: 'x' }])))).rejects.toMatchObject({ code: 'zipNoHistory' })
  })

  it('rejects broken gzip data', async () => {
    await expect(extractHistoryTgz(blob(new Uint8Array([0x1f, 0x8b, 8, 0, 1, 2, 3, 4])))).rejects.toMatchObject({ code: 'zipUnsupported' })
  })
})
