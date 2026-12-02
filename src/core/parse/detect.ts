/** 從檔案開頭（約 4KB）判斷是 Takeout 的 HTML 還是 JSON；都不是時回傳 null */
export function detectFormat(head: string): 'html' | 'json' | null {
  const s = head.replace(/^\uFEFF/, '').trimStart()
  if (s.startsWith('[')) return 'json'
  if (/outer-cell|<html|<!doctype html/i.test(s)) return 'html'
  return null
}
