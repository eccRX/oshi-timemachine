import { ParseError } from './errors'

// Takeout 的 zip 動輒好幾 GB（含影片），不能整包讀進記憶體：
// 只讀檔尾找 central directory，再用 Blob.slice 取出 watch-history 那一段解壓。

const SIG_EOCD = 0x06054b50
const SIG_Z64_LOC = 0x07064b50
const SIG_Z64_EOCD = 0x06064b50
const SIG_CD = 0x02014b50
const SIG_LOCAL = 0x04034b50
const MAX32 = 0xffffffff

interface Entry {
  name: string
  method: number
  flags: number
  comp: number
  local: number
}

const read = async (b: Blob, start: number, end: number) => new DataView(await b.slice(start, end).arrayBuffer())
const u64 = (dv: DataView, o: number) => Number(dv.getBigUint64(o, true))

async function centralDirectory(file: Blob): Promise<{ offset: number; size: number; count: number }> {
  const tailLen = Math.min(file.size, 65557 + 20)
  const tailStart = file.size - tailLen
  const tail = await read(file, tailStart, file.size)
  let p = tail.byteLength - 22
  while (p >= 0 && tail.getUint32(p, true) !== SIG_EOCD) p--
  if (p < 0) throw new ParseError('zipUnsupported')
  let count = tail.getUint16(p + 10, true)
  let size = tail.getUint32(p + 12, true)
  let offset = tail.getUint32(p + 16, true)
  // Zip64：EOCD 的前 20 bytes 是 locator
  if (p >= 20 && tail.getUint32(p - 20, true) === SIG_Z64_LOC) {
    const z64 = u64(tail, p - 20 + 8)
    const rec = await read(file, z64, z64 + 56)
    if (rec.getUint32(0, true) !== SIG_Z64_EOCD) throw new ParseError('zipUnsupported')
    count = u64(rec, 32)
    size = u64(rec, 40)
    offset = u64(rec, 48)
  }
  return { offset, size, count }
}

function parseEntries(cd: DataView, count: number): Entry[] {
  const dec = new TextDecoder()
  const out: Entry[] = []
  let p = 0
  for (let i = 0; i < count && p + 46 <= cd.byteLength; i++) {
    if (cd.getUint32(p, true) !== SIG_CD) break
    const flags = cd.getUint16(p + 8, true)
    const method = cd.getUint16(p + 10, true)
    let comp = cd.getUint32(p + 20, true)
    const uncomp = cd.getUint32(p + 24, true)
    const nameLen = cd.getUint16(p + 28, true)
    const extraLen = cd.getUint16(p + 30, true)
    const commentLen = cd.getUint16(p + 32, true)
    let local = cd.getUint32(p + 42, true)
    const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nameLen))
    // zip64 extra field（0x0001）：依序只放「32-bit 欄位是 0xFFFFFFFF」的那些值
    let e = p + 46 + nameLen
    const eEnd = e + extraLen
    while (e + 4 <= eEnd) {
      const id = cd.getUint16(e, true)
      const len = cd.getUint16(e + 2, true)
      if (id === 0x0001) {
        let q = e + 4
        if (uncomp === MAX32) q += 8
        if (comp === MAX32) {
          comp = u64(cd, q)
          q += 8
        }
        if (local === MAX32) local = u64(cd, q)
      }
      e += 4 + len
    }
    out.push({ name, method, flags, comp, local })
    p = eEnd + commentLen
  }
  return out
}

async function inflate(file: Blob, e: Entry): Promise<string> {
  if (e.flags & 1) throw new ParseError('zipUnsupported')
  const lh = await read(file, e.local, e.local + 30)
  if (lh.getUint32(0, true) !== SIG_LOCAL) throw new ParseError('zipUnsupported')
  const start = e.local + 30 + lh.getUint16(26, true) + lh.getUint16(28, true)
  const data = file.slice(start, start + e.comp)
  if (e.method === 0) return data.text()
  if (e.method !== 8) throw new ParseError('zipUnsupported')
  return new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
}

/** zip 中找出 watch-history.json（優先）或 watch-history.html 並解壓成文字 */
export async function extractHistory(file: Blob): Promise<{ name: string; text: string }> {
  const { offset, size, count } = await centralDirectory(file)
  if (offset + size > file.size) throw new ParseError('zipUnsupported')
  const entries = parseEntries(await read(file, offset, offset + size), count)
  const pick = (ext: string) => entries.find((x) => x.name.toLowerCase().endsWith(`watch-history.${ext}`))
  const hit = pick('json') ?? pick('html')
  if (!hit) throw new ParseError('zipNoHistory')
  return { name: hit.name, text: await inflate(file, hit) }
}
