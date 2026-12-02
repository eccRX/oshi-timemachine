// 把 fflate 產生的一般 zip 改寫成 Zip64：
// central directory 每一筆的 sizes／offset 填 0xFFFFFFFF 並加上 zip64 extra field，
// 再加上 Zip64 EOCD record ＋ locator，原本的 EOCD 欄位填 0xFFFF／0xFFFFFFFF。
export function toZip64(zip: Uint8Array): Uint8Array {
  const dv = new DataView(zip.buffer, zip.byteOffset, zip.byteLength)
  let eocd = zip.length - 22
  while (dv.getUint32(eocd, true) !== 0x06054b50) eocd--
  const entries = dv.getUint16(eocd + 10, true)
  const cdOffset = dv.getUint32(eocd + 16, true)

  const parts: Uint8Array[] = []
  let p = cdOffset
  for (let i = 0; i < entries; i++) {
    const nameLen = dv.getUint16(p + 28, true)
    const extraLen = dv.getUint16(p + 30, true)
    const commentLen = dv.getUint16(p + 32, true)
    const comp = dv.getUint32(p + 20, true)
    const uncomp = dv.getUint32(p + 24, true)
    const local = dv.getUint32(p + 42, true)
    const head = zip.slice(p, p + 46)
    const hv = new DataView(head.buffer)
    hv.setUint32(20, 0xffffffff, true)
    hv.setUint32(24, 0xffffffff, true)
    hv.setUint32(42, 0xffffffff, true)
    hv.setUint16(30, extraLen + 28, true)
    const extra = new Uint8Array(28)
    const ev = new DataView(extra.buffer)
    ev.setUint16(0, 0x0001, true)
    ev.setUint16(2, 24, true)
    ev.setBigUint64(4, BigInt(uncomp), true)
    ev.setBigUint64(12, BigInt(comp), true)
    ev.setBigUint64(20, BigInt(local), true)
    parts.push(head, zip.slice(p + 46, p + 46 + nameLen + extraLen), extra, zip.slice(p + 46 + nameLen + extraLen, p + 46 + nameLen + extraLen + commentLen))
    p += 46 + nameLen + extraLen + commentLen
  }
  const cd = concat(parts)
  const z64Offset = cdOffset + cd.length

  const rec = new Uint8Array(56)
  const rv = new DataView(rec.buffer)
  rv.setUint32(0, 0x06064b50, true)
  rv.setBigUint64(4, 44n, true)
  rv.setUint16(12, 45, true)
  rv.setUint16(14, 45, true)
  rv.setBigUint64(24, BigInt(entries), true)
  rv.setBigUint64(32, BigInt(entries), true)
  rv.setBigUint64(40, BigInt(cd.length), true)
  rv.setBigUint64(48, BigInt(cdOffset), true)

  const loc = new Uint8Array(20)
  const lv = new DataView(loc.buffer)
  lv.setUint32(0, 0x07064b50, true)
  lv.setBigUint64(8, BigInt(z64Offset), true)
  lv.setUint32(16, 1, true)

  const end = new Uint8Array(22)
  const nv = new DataView(end.buffer)
  nv.setUint32(0, 0x06054b50, true)
  nv.setUint16(8, 0xffff, true)
  nv.setUint16(10, 0xffff, true)
  nv.setUint32(12, 0xffffffff, true)
  nv.setUint32(16, 0xffffffff, true)

  return concat([zip.slice(0, cdOffset), cd, rec, loc, end])
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((a, b) => a + b.length, 0))
  let o = 0
  for (const x of parts) {
    out.set(x, o)
    o += x.length
  }
  return out
}
