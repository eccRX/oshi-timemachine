import { describe, expect, it } from 'vitest'
import { loadFile } from '../../src/core/load'

// 整個檔案讀成文字前，要先從開頭判斷格式：數 GB 的 .tgz 或影片不能被 file.text() 整個讀進來
const guarded = (bytes: Uint8Array<ArrayBuffer>) => {
  const b = new Blob([bytes])
  b.text = () => Promise.reject(new Error('read whole file'))
  return b
}

describe('loadFile format sniffing', () => {
  it('rejects a gzip (Takeout .tgz) archive with a dedicated code, without reading it whole', async () => {
    const tgz = new Uint8Array([0x1f, 0x8b, 0x08, 0x00, 1, 2, 3, 4])
    await expect(loadFile(guarded(tgz), 'takeout.tgz')).rejects.toMatchObject({ code: 'gzipArchive' })
  })

  it('rejects an unknown binary file as notTakeout, without reading it whole', async () => {
    const mp4 = new Uint8Array([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d])
    await expect(loadFile(guarded(mp4), 'clip.mp4')).rejects.toMatchObject({ code: 'notTakeout' })
  })
})
