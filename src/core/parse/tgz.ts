import { ParseError } from './errors'

// Takeout の .tgz（tar + gzip）から watch-history を取り出す。
// 数 GB（動画入り）でもメモリに載せないよう、gzip を串流で解きながら tar のヘッダーだけを読み、
// 目的のファイル以外は読み捨てる。見つかった時点で解凍を打ち切る。
// tar は先頭から順にしか読めないので、zip と違って json／html の優先はなく、先に出てきた方を使う。

const HIST_RX = /(^|\/)watch-history\.(json|html?)$/i
const td = new TextDecoder()

/** ストリームから必要なバイト数だけ取り出す小さなキュー */
class Source {
  private chunks: Uint8Array[] = []
  private len = 0
  private done = false
  constructor(private r: ReadableStreamDefaultReader<Uint8Array>) {}

  async fill(n: number): Promise<boolean> {
    while (this.len < n && !this.done) {
      const { value, done } = await this.r.read()
      if (done) this.done = true
      else if (value.length) {
        this.chunks.push(value)
        this.len += value.length
      }
    }
    return this.len >= n
  }

  /** fill(n) 済みであること */
  take(n: number): Uint8Array {
    const out = new Uint8Array(n)
    let o = 0
    while (o < n) {
      const c = this.chunks[0]
      const k = Math.min(c.length, n - o)
      out.set(c.subarray(0, k), o)
      o += k
      if (k === c.length) this.chunks.shift()
      else this.chunks[0] = c.subarray(k)
    }
    this.len -= n
    return out
  }

  async skip(n: number): Promise<boolean> {
    while (n > 0) {
      if (!this.len && !(await this.fill(1))) return false
      const c = this.chunks[0]
      if (c.length <= n) {
        n -= c.length
        this.len -= c.length
        this.chunks.shift()
      } else {
        this.chunks[0] = c.subarray(n)
        this.len -= n
        n = 0
      }
    }
    return true
  }
}

const str = (h: Uint8Array, a: number, n: number) => {
  const s = h.subarray(a, a + n)
  const z = s.indexOf(0)
  return td.decode(z < 0 ? s : s.subarray(0, z))
}

/** サイズ欄：通常は 8 進数、8GB 超は先頭ビットが立った base-256（GNU 拡張） */
function sizeOf(h: Uint8Array): number {
  if (h[124] & 0x80) {
    let v = h[124] & 0x7f
    for (let i = 125; i < 136; i++) v = v * 256 + h[i]
    return v
  }
  return parseInt(str(h, 124, 12).trim() || '0', 8)
}

/** pax 拡張ヘッダー（"LEN key=value\n" の並び）から path を取り出す */
function paxPath(s: string): string | null {
  for (const line of s.split('\n')) {
    const m = /^\d+ path=(.*)$/.exec(line)
    if (m) return m[1]
  }
  return null
}

export async function extractHistoryTgz(file: Blob, onProgress?: (r: number) => void): Promise<{ name: string; text: string }> {
  let read = 0
  const counted = file.stream().pipeThrough(
    new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform(chunk, ctl) {
        read += chunk.byteLength
        onProgress?.(read / file.size)
        ctl.enqueue(chunk)
      },
    }),
  )
  const reader = counted.pipeThrough(new DecompressionStream('gzip')).getReader()
  const src = new Source(reader)
  try {
    let longName: string | null = null
    while (await src.fill(512)) {
      const h = src.take(512)
      if (h.every((b) => b === 0)) break // アーカイブの終端
      const size = sizeOf(h)
      const padded = Math.ceil(size / 512) * 512
      const type = h[156] ? String.fromCharCode(h[156]) : '0'

      // 長いパス：GNU の L エントリ／pax の x エントリは次のエントリの名前になる
      if (type === 'L' || type === 'x' || type === 'g') {
        if (!(await src.fill(padded))) break
        const data = td.decode(src.take(padded).subarray(0, size))
        if (type === 'L') longName = data.replace(/\0[\s\S]*$/, '')
        else if (type === 'x') longName = paxPath(data) ?? longName
        continue
      }
      const prefix = str(h, 257, 5) === 'ustar' ? str(h, 345, 155) : ''
      const name = longName ?? (prefix ? `${prefix}/${str(h, 0, 100)}` : str(h, 0, 100))
      longName = null

      if ((type === '0' || type === '7') && HIST_RX.test(name)) {
        if (!(await src.fill(size))) throw new ParseError('zipUnsupported')
        const text = td.decode(src.take(size))
        void reader.cancel()
        return { name, text }
      }
      if (!(await src.skip(padded))) break
    }
  } catch (e) {
    if (e instanceof ParseError) throw e
    // 壊れた gzip／途中で切れたファイル
    throw new ParseError('zipUnsupported')
  }
  throw new ParseError('zipNoHistory')
}
