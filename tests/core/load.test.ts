import { describe, expect, it } from 'vitest'
import { loadFile } from '../../src/core/load'
import { makeTgz } from '../helpers/tar'

// 整個檔案讀成文字前，要先從開頭判斷格式：數 GB 的 .tgz 或影片不能被 file.text() 整個讀進來
const guarded = (bytes: Uint8Array<ArrayBuffer>) => {
  const b = new Blob([bytes])
  b.text = () => Promise.reject(new Error('read whole file'))
  return b
}

describe('loadFile format sniffing', () => {
  it('loads a Takeout .tgz without reading it whole as text', async () => {
    const json = JSON.stringify([
      { header: 'YouTube', title: 'Watched テスト', titleUrl: 'https://www.youtube.com/watch?v=AAAAAAAAAA1', time: '2024-05-05T01:00:00.000Z', subtitles: [{ name: 'ch', url: 'https://www.youtube.com/channel/UC1' }] },
    ])
    const tgz = makeTgz([{ name: 'Takeout/a.mp4', data: 'x'.repeat(3000) }, { name: 'Takeout/YouTube と YouTube Music/履歴/watch-history.json', data: json }])
    const ds = await loadFile(guarded(tgz as Uint8Array<ArrayBuffer>), 'takeout.tgz')
    expect(ds.tm).toHaveLength(1)
    expect(ds.meta.fileName).toContain('watch-history.json')
  })

  it('reports a broken gzip as an unreadable archive', async () => {
    const tgz = new Uint8Array([0x1f, 0x8b, 0x08, 0x00, 1, 2, 3, 4])
    await expect(loadFile(guarded(tgz), 'takeout.tgz')).rejects.toMatchObject({ code: 'zipUnsupported' })
  })

  it('rejects an unknown binary file as notTakeout, without reading it whole', async () => {
    const mp4 = new Uint8Array([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d])
    await expect(loadFile(guarded(mp4), 'clip.mp4')).rejects.toMatchObject({ code: 'notTakeout' })
  })
})
