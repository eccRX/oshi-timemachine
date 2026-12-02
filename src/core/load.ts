import { buildDataset } from './dataset'
import { detectFormat } from './parse/detect'
import { ParseError } from './parse/errors'
import { parseTakeoutHtml } from './parse/html'
import { parseTakeoutJson } from './parse/json'
import { extractHistory } from './parse/zip'
import type { Dataset } from './types'

export type Phase = 'read' | 'unzip' | 'parse' | 'classify'
export type ProgressFn = (phase: Phase, ratio: number) => void

const browserOffset = (ms: number) => -new Date(ms).getTimezoneOffset()

/** 檔案（html / json / zip）→ Dataset。worker 與測試共用 */
export async function loadFile(file: Blob, fileName: string, onProgress: ProgressFn = () => {}): Promise<Dataset> {
  onProgress('read', 0)
  const magic = new Uint8Array(await file.slice(0, 4).arrayBuffer())
  let name = fileName
  let text: string
  if (magic[0] === 0x50 && magic[1] === 0x4b && magic[2] === 3 && magic[3] === 4) {
    onProgress('unzip', 0)
    const hit = await extractHistory(file)
    name = hit.name
    text = hit.text
  } else {
    text = await file.text()
  }
  onProgress('read', 1)

  const fmt = detectFormat(text.slice(0, 4096))
  if (!fmt) throw new ParseError('notTakeout')
  const result =
    fmt === 'html' ? parseTakeoutHtml(text, (r) => onProgress('parse', r)) : parseTakeoutJson(text, browserOffset)
  if (!result.records.length) throw new ParseError('empty')

  onProgress('classify', 0)
  const ds = buildDataset(result, fmt, name)
  onProgress('classify', 1)
  return ds
}
