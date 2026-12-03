/** ファイルの先頭（約 4KB）から、Takeout の HTML か JSON かを判定する。どちらでもなければ null */
export function detectFormat(head: string): 'html' | 'json' | null {
  const s = head.replace(/^\uFEFF/, '').trimStart()
  if (s.startsWith('[')) return 'json'
  if (/outer-cell|<html|<!doctype html/i.test(s)) return 'html'
  return null
}
