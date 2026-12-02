import { zipSync, strToU8 as enc } from 'fflate'
import { describe, expect, it } from 'vitest'
import { extractHistory } from '../../../src/core/parse/zip'
import { toZip64 } from '../../helpers/zip64'

const blob = (z: Uint8Array) => new Blob([z as Uint8Array<ArrayBuffer>])
const HIST = 'Takeout/YouTube と YouTube Music/履歴/watch-history.html'

describe('extractHistory', () => {
  it('finds a deflated watch-history.html among other entries', async () => {
    const z = zipSync({ 'Takeout/a.txt': enc('x'), [HIST]: [enc('<html>ok</html>'), { level: 6 }] })
    expect(await extractHistory(blob(z))).toEqual({ name: HIST, text: '<html>ok</html>' })
  })

  it('reads stored entries and prefers json over html', async () => {
    const z = zipSync({ 'w/watch-history.html': [enc('h'), { level: 0 }], 'w/watch-history.json': [enc('[]'), { level: 0 }] })
    expect((await extractHistory(blob(z))).text).toBe('[]')
  })

  it('matches the file name case-insensitively and decodes UTF-8 content', async () => {
    const z = zipSync({ 'X/Watch-History.HTML': [enc('<html>日本語</html>'), { level: 9 }] })
    expect((await extractHistory(blob(z))).text).toBe('<html>日本語</html>')
  })

  it('rejects zips without a history file', async () => {
    await expect(extractHistory(blob(zipSync({ 'a.txt': enc('x') })))).rejects.toMatchObject({ code: 'zipNoHistory' })
  })

  it('rejects files that are not zips', async () => {
    await expect(extractHistory(new Blob(['not a zip at all']))).rejects.toMatchObject({ code: 'zipUnsupported' })
  })

  it('reads Zip64 archives with 64-bit central directory fields', async () => {
    const z = toZip64(zipSync({ 'Takeout/a.txt': enc('x'), [HIST]: [enc('<html>ok</html>'), { level: 6 }] }))
    await expect(extractHistory(blob(z))).resolves.toMatchObject({ text: '<html>ok</html>' })
  })
})
