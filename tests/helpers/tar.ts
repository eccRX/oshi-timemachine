// テスト用の最小 tar ビルダー（ustar／GNU longname／pax／base-256 サイズ）
import { gzipSync } from 'fflate'

export interface TarEntry {
  name: string
  data: Uint8Array | string
  /** 'ustar'：100 バイト超は prefix に分ける。'gnu'：L エントリ。'pax'：x エントリ */
  longName?: 'ustar' | 'gnu' | 'pax'
  /** サイズ欄を base-256（GNU の 8GB 超形式）で書く */
  base256?: boolean
}

const te = new TextEncoder()
const bytes = (d: Uint8Array | string) => (typeof d === 'string' ? te.encode(d) : d)

function header(name: Uint8Array, size: number, type: string, prefix?: Uint8Array, base256 = false): Uint8Array {
  const h = new Uint8Array(512)
  h.set(name.subarray(0, 100), 0)
  h.set(te.encode('0000644\0'), 100)
  h.set(te.encode('0000000\0'), 108)
  h.set(te.encode('0000000\0'), 116)
  if (base256) {
    h[124] = 0x80
    let v = size
    for (let i = 135; i > 124; i--) {
      h[i] = v & 0xff
      v = Math.floor(v / 256)
    }
  } else h.set(te.encode(size.toString(8).padStart(11, '0') + '\0'), 124)
  h.set(te.encode('00000000000\0'), 136)
  h[156] = type.charCodeAt(0)
  h.set(te.encode('ustar\0'), 257)
  h.set(te.encode('00'), 263)
  if (prefix) h.set(prefix.subarray(0, 155), 345)
  h.fill(0x20, 148, 156)
  let sum = 0
  for (const b of h) sum += b
  h.set(te.encode(sum.toString(8).padStart(6, '0') + '\0 '), 148)
  return h
}
const pad = (d: Uint8Array) => {
  const out = new Uint8Array(Math.ceil(d.length / 512) * 512)
  out.set(d)
  return out
}

export function makeTar(entries: TarEntry[]): Uint8Array {
  const parts: Uint8Array[] = []
  for (const e of entries) {
    const data = bytes(e.data)
    const full = te.encode(e.name)
    if (full.length > 100 && e.longName === 'gnu') {
      const ln = te.encode(e.name + '\0')
      parts.push(header(te.encode('././@LongLink'), ln.length, 'L'), pad(ln))
      parts.push(header(full, data.length, '0', undefined, e.base256), pad(data))
    } else if (full.length > 100 && e.longName === 'pax') {
      const rec = (k: string, v: string) => {
        const body = ` ${k}=${v}\n`
        let n = te.encode(body).length + 1
        while (String(n).length + te.encode(body).length !== n) n++
        return n + body
      }
      const px = te.encode(rec('path', e.name))
      parts.push(header(te.encode('PaxHeader/x'), px.length, 'x'), pad(px))
      parts.push(header(full, data.length, '0', undefined, e.base256), pad(data))
    } else if (full.length > 100) {
      // ustar：最後の "/" で prefix と name に分ける
      const s = e.name
      const cut = s.lastIndexOf('/')
      parts.push(header(te.encode(s.slice(cut + 1)), data.length, '0', te.encode(s.slice(0, cut)), e.base256), pad(data))
    } else parts.push(header(full, data.length, '0', undefined, e.base256), pad(data))
  }
  parts.push(new Uint8Array(1024))
  const total = parts.reduce((a, p) => a + p.length, 0)
  const out = new Uint8Array(total)
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

export const makeTgz = (entries: TarEntry[]) => gzipSync(makeTar(entries))
