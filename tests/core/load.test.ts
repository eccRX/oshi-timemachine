import { describe, expect, it } from 'vitest'
import { loadFile } from '../../src/core/load'

// 受け付けるのは watch-history.html／.json だけ。それ以外は全体を文字列にする前に、先頭だけ見て弾く
// （数 GB の zip や動画を file.text() で読むとタブごと落ちる）
const guarded = (bytes: Uint8Array<ArrayBuffer>) => {
  const b = new Blob([bytes])
  b.text = () => Promise.reject(new Error('read whole file'))
  return b
}

describe('loadFile accepts only HTML or JSON', () => {
  it('rejects a Takeout .zip and asks to extract it first', async () => {
    const zip = new Uint8Array([0x50, 0x4b, 3, 4, 20, 0, 0, 0])
    await expect(loadFile(guarded(zip), 'takeout.zip')).rejects.toMatchObject({ code: 'archive' })
  })

  it('rejects a Takeout .tgz and asks to extract it first', async () => {
    const tgz = new Uint8Array([0x1f, 0x8b, 0x08, 0x00, 1, 2, 3, 4])
    await expect(loadFile(guarded(tgz), 'takeout.tgz')).rejects.toMatchObject({ code: 'archive' })
  })

  it('rejects an unknown binary file as notTakeout, without reading it whole', async () => {
    const mp4 = new Uint8Array([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d])
    await expect(loadFile(guarded(mp4), 'clip.mp4')).rejects.toMatchObject({ code: 'notTakeout' })
  })

  it('loads a watch-history.json', async () => {
    const json = JSON.stringify([
      { header: 'YouTube', title: 'Watched テスト', titleUrl: 'https://www.youtube.com/watch?v=AAAAAAAAAA1', time: '2024-05-05T01:00:00.000Z', subtitles: [{ name: 'ch', url: 'https://www.youtube.com/channel/UC1' }] },
    ])
    const ds = await loadFile(new Blob([json]), 'watch-history.json')
    expect(ds.tm).toHaveLength(1)
  })
})
