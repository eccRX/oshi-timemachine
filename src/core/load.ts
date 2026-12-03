import { buildDataset } from './dataset'
import { detectFormat } from './parse/detect'
import { ParseError } from './parse/errors'
import { parseTakeoutHtml } from './parse/html'
import { parseTakeoutJson } from './parse/json'
import type { Dataset } from './types'

export type Phase = 'read' | 'parse' | 'classify'
export type ProgressFn = (phase: Phase, ratio: number) => void

const browserOffset = (ms: number) => -new Date(ms).getTimezoneOffset()

/**
 * watch-history.html／.json → Dataset。worker とテストで共用する。
 * 受け付けるのはこの 2 つだけ。zip／tgz や動画などは、全体を文字列にする前に先頭だけ見て弾く
 * （数 GB のファイルを file.text() で読むとタブごと落ちる）
 */
export async function loadFile(file: Blob, fileName: string, onProgress: ProgressFn = () => {}): Promise<Dataset> {
  onProgress('read', 0)
  const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer())
  // zip（先頭 50 4b 03 04）と gzip（1f 8b）：Takeout の圧縮ファイルのまま渡された → 展開してもらう
  const isZip = head[0] === 0x50 && head[1] === 0x4b && head[2] === 3 && head[3] === 4
  const isGzip = head[0] === 0x1f && head[1] === 0x8b
  if (isZip || isGzip) throw new ParseError('archive')
  if (!detectFormat(new TextDecoder().decode(head))) throw new ParseError('notTakeout')
  const text = await file.text()
  onProgress('read', 1)

  const fmt = detectFormat(text.slice(0, 4096))
  if (!fmt) throw new ParseError('notTakeout')
  const result =
    fmt === 'html' ? parseTakeoutHtml(text, (r) => onProgress('parse', r)) : parseTakeoutJson(text, browserOffset)
  if (!result.records.length) throw new ParseError('empty')

  onProgress('classify', 0)
  const ds = buildDataset(result, fmt, fileName)
  onProgress('classify', 1)
  return ds
}
