// 表示用の小さなユーティリティ。ツールチップの html では、動的な文字列を必ず先に esc() する

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** 要素にバインドする：v-bind="tipA(html)"。属性値のエスケープは Vue が行うが、html 内の動的な文字列は自分で esc() すること */
export const tipA = (html: string) => ({ 'data-tip': html })

/**
 * ツールチップの最後の防御線：グラフで使うタグ（b / br / small / 色見本の span）だけを残し、
 * それ以外の `<` `>` はすべて文字として扱う。呼び出し側が esc() を忘れても、タイトル中の HTML は実行されない
 */
const SAFE_TAG = /^<(?:\/?(?:b|small|span)|br)>$|^<span class="sw" style="background:var\(--[a-z0-9-]+\)">$/
export const sanitizeTip = (html: string) =>
  html.replace(/<[^<>]*>|[<>]/g, (t) => (SAFE_TAG.test(t) ? t : t.replace(/</g, '&lt;').replace(/>/g, '&gt;')))

export const fmt = (n: number) => Number(n).toLocaleString('ja-JP')
export const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0)

export function niceStep(x: number): number {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(x, 1e-9))))
  const f = x / p
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p
}
export const fmtK = (v: number) => (v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : String(Math.round(v * 10) / 10))

/** 連続量を分位数で区切る → 0..5（--q0..--q5 に対応。0 = データなし） */
export function binner(values: Iterable<number>): (n: number) => number {
  const v = [...values].filter((x) => x > 0).sort((a, b) => a - b)
  if (!v.length) return () => 0
  const q = [0.2, 0.4, 0.6, 0.8].map((p) => v[Math.floor(p * (v.length - 1))])
  return (n) => (n <= 0 ? 0 : n <= q[0] ? 1 : n <= q[1] ? 2 : n <= q[2] ? 3 : n <= q[3] ? 4 : 5)
}

export const WD = ['月', '火', '水', '木', '金', '土', '日']
export const BANDS: [string, string][] = [
  ['朝', '5–10時'],
  ['昼', '10–17時'],
  ['夕方', '17–20時'],
  ['夜', '20–24時'],
  ['深夜', '0–5時'],
]
export const bandOf = (h: number) => (h < 5 ? 4 : h < 10 ? 0 : h < 17 ? 1 : h < 20 ? 2 : 3)

const pad = (n: number) => String(n).padStart(2, '0')
export const dISO = (di: number) => new Date(di * 86400000).toISOString().slice(0, 10)
export const dJP = (di: number) => dISO(di).replace(/-/g, '/')
export const tJP = (tm: number) => {
  const di = Math.floor(tm / 1440)
  const m = tm - di * 1440
  return `${dJP(di)} ${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}
export const hmJP = (tm: number) => {
  const m = tm - Math.floor(tm / 1440) * 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}
export const miJP = (mi: number) => `${Math.floor(mi / 12)}/${pad((mi % 12) + 1)}`
export const hourJP = (h: number) => `${h}時台`

export const ytV = (id: string) => 'https://www.youtube.com/watch?v=' + encodeURIComponent(id)
export const ytC = (id: string) => 'https://www.youtube.com/channel/' + encodeURIComponent(id)
