// CardModel を 1200×675 の乗車券風の画像に描く
import { binner, fmt } from '../../core/format'
import type { CardModel } from './cards'

export const CARD_W = 1200
export const CARD_H = 675

// Canvas からは CSS 変数を読めないので、style.css の 2 種類のパレットをここに写している（色を変えるときは両方直すこと）
const PALETTE = {
  light: {
    ticket: '#dcebe3', pattern: '#c6dcd0', stripe: '#2a2f38', ink: '#15233b', ink2: '#4c5a70', ink3: '#7a8698',
    line: '#a9bfb3', stamp: '#b8185a', track: '#c9d8cf',
    s: { '--s1': '#257de0', '--s2': '#f47230', '--s3': '#00b894', '--s4': '#f2a600', '--s5': '#ee7fac', '--s6': '#008a17', '--s7': '#6a4ce2', '--s8': '#ec4647', '--other': '#b5b3ad' } as Record<string, string>,
    q: ['#e4ece7', '#cce3fd', '#9dc8f7', '#519ced', '#2370cd', '#0e3d7e'],
  },
  dark: {
    ticket: '#1b3040', pattern: '#22394b', stripe: '#05080d', ink: '#e8eef6', ink2: '#a5b2c6', ink3: '#74839a',
    line: '#35506b', stamp: '#ff6fa5', track: '#283c57',
    s: { '--s1': '#338ced', '--s2': '#e76624', '--s3': '#00a888', '--s4': '#d28e05', '--s5': '#e24d8b', '--s6': '#0aac23', '--s7': '#9887ef', '--s8': '#eb6263', '--other': '#5c5c5c' } as Record<string, string>,
    q: ['#1c2c41', '#0e3d7e', '#1757ac', '#2370cd', '#519ced', '#9dc8f7'],
  },
}
type Pal = (typeof PALETTE)['light']

const SANS = "'Zen Kaku Gothic New', 'Hiragino Sans', 'Yu Gothic UI', 'Meiryo', sans-serif"
const DOT = "'DotGothic16', 'Zen Kaku Gothic New', monospace"
const sans = (w: number, px: number) => `${w} ${px}px ${SANS}`
const dot = (px: number) => `400 ${px}px ${DOT}`
const WDS = ['月', '火', '水', '木', '金', '土', '日']
const SITE = '視聴履歴分析'
const X0 = 64
const X1 = CARD_W - 64

export const siteUrl = () => (import.meta.env.VITE_SITE_URL as string | undefined) || location.origin + '/'

/** フォントは unicode-range の切片で読み込まれる：描く文字を先にすべて読み込んでおかないと、canvas はシステムの既定フォントで描いてしまう */
async function loadFonts(m: CardModel) {
  const text = [SITE, m.heading, m.period, m.subject ?? '', m.basis ?? '', 'ファイルはブラウザの中だけで集計', ...m.facts.flatMap((f) => [f.k, f.v, f.u ?? '']), ...m.rows.flatMap((r) => [r.label, r.sub ?? '']), ...(m.cols ?? []).flatMap((col) => [col.label, ...col.facts.flatMap((f) => [f.k, f.v, f.u ?? '']), ...(col.rows ?? []).map((r) => r.label)]), WDS.join(''), 'abcdefghijklmnopqrstuvwxyz.-:/', '0123456789,回日時台、〜年月①②③④⑤'].join('')
  const specs = [sans(400, 20), sans(700, 20), sans(900, 20), dot(20)]
  await Promise.all(specs.map((s) => document.fonts.load(s, text)))
}

function fit(c: CanvasRenderingContext2D, s: string, max: number) {
  if (c.measureText(s).width <= max) return s
  let t = s
  while (t.length > 1 && c.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}

/** チャンネル名：入りきらないときは「日本語名 / English」「日本語名 -English-」の前半だけにしてから切り詰める */
function nameFit(c: CanvasRenderingContext2D, s: string, max: number) {
  if (c.measureText(s).width <= max) return s
  const head = s.split(/\s*[/／|｜]\s*|\s+-/)[0].trim()
  return fit(c, head && head !== s ? head : s, max)
}

function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left', max?: number) {
  c.font = font
  c.fillStyle = color
  c.textAlign = align
  c.fillText(max ? fit(c, s, max) : s, x, y)
}

/** 数値＋単位（単位はひと回り小さく） */
function valueWithUnit(c: CanvasRenderingContext2D, v: string, u: string | undefined, x: number, y: number, px0: number, p: Pal, max: number) {
  // 収まらないときはまず文字を縮め（最小 6 割まで）、それでも収まらなければ切り詰める
  let px = px0
  c.font = dot(px)
  while (px > px0 * 0.6 && c.measureText(v).width > max) c.font = dot((px -= 2))
  const vv = fit(c, v, max)
  text(c, vv, x, y, dot(px), p.ink)
  if (u) {
    c.font = dot(px)
    const w = c.measureText(vv).width
    text(c, u, x + w + 6, y, sans(700, Math.round(px * 0.45)), p.ink2)
  }
}

function frame(c: CanvasRenderingContext2D, m: CardModel, p: Pal, url: string) {
  c.fillStyle = p.ticket
  c.fillRect(0, 0, CARD_W, CARD_H)
  // 乗車券の斜線の地紋
  c.strokeStyle = p.pattern
  c.lineWidth = 2
  for (let x = -CARD_H; x < CARD_W; x += 14) {
    c.beginPath()
    c.moveTo(x, CARD_H)
    c.lineTo(x + CARD_H, 0)
    c.stroke()
  }
  // 上部の黒い帯
  c.fillStyle = p.stripe
  c.fillRect(0, 0, CARD_W, 64)
  text(c, SITE, X0, 43, dot(28), '#ffffff')
  text(c, 'YouTube 視聴履歴', X1, 41, sans(700, 18), '#c9d3df', 'right')
  // 見出しと期間
  text(c, m.heading, X0, 140, sans(900, 46), p.ink, 'left', 760)
  text(c, m.period, X0, 186, dot(28), p.ink2)
  // 下端の切り取り線
  c.strokeStyle = p.line
  c.setLineDash([10, 8])
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(X0, 600)
  c.lineTo(X1, 600)
  c.stroke()
  c.setLineDash([])
  text(c, SITE, X1, 640, sans(900, 20), p.ink, 'right')
  c.font = sans(900, 20)
  let w = c.measureText(SITE).width
  if (url) {
    const u = url.replace(/^https?:\/\//, '').replace(/\/$/, '')
    text(c, u, X1 - w - 16, 640, dot(20), p.ink2, 'right')
    c.font = dot(20)
    w += 16 + c.measureText(u).width
  }
  const max = X1 - X0 - w - 32
  // 集計の条件があるときは 2 行：数字の読み方に関わるので条件を上に、強めの色で
  if (m.basis) {
    text(c, m.basis, X0, 630, sans(700, 17), p.ink2, 'left', max)
    text(c, 'ファイルはブラウザの中だけで集計', X0, 657, sans(400, 15), p.ink3, 'left', max)
  } else text(c, 'ファイルはブラウザの中だけで集計', X0, 640, sans(400, 17), p.ink3, 'left', max)
}

function bars(c: CanvasRenderingContext2D, m: CardModel, p: Pal, x: number, y: number, w: number, rowH: number, from = 0, mx = Math.max(1, ...m.rows.map((r) => r.n))) {
  m.rows.forEach((r, k) => {
    const yy = y + k * rowH
    const rank = String(from + k + 1)
    text(c, rank, x, yy + 26, dot(26), p.ink3)
    text(c, fmt(r.n), x + w, yy + 26, dot(24), p.ink, 'right')
    c.font = dot(24)
    const nw = c.measureText(fmt(r.n)).width
    c.font = sans(700, 26)
    text(c, nameFit(c, r.label, w - 40 - nw - 20), x + 40, yy + 26, sans(700, 26), p.ink)
    const bw = w - 40
    c.fillStyle = p.track
    c.fillRect(x + 40, yy + 40, bw, 8)
    c.fillStyle = p.s[r.color] ?? p.s['--other']
    c.fillRect(x + 40, yy + 40, Math.max(4, (bw * r.n) / mx), 8)
  })
}

function facts(c: CanvasRenderingContext2D, m: CardModel, p: Pal, x: number, y: number, colW: number, cols: number, rowH: number, px: number) {
  m.facts.forEach((f, k) => {
    const fx = x + (k % cols) * colW
    const fy = y + Math.floor(k / cols) * rowH
    text(c, f.k, fx, fy, sans(700, 20), p.ink2)
    valueWithUnit(c, f.v, f.u, fx, fy + px + 14, px, p, colW - (f.u ? 70 : 20))
  })
}

/** compare：1 チャンネル 1 列。2 つのときは列が広いので、項目を 2 段組みにする */
function columns(c: CanvasRenderingContext2D, m: CardModel, p: Pal) {
  const cols = m.cols ?? []
  if (!cols.length) return
  const gap = 32
  const cw = (X1 - X0 - gap * (cols.length - 1)) / cols.length
  const sub = cols.length <= 2 ? 2 : 1
  const px = cols.length <= 2 ? 40 : 30
  const rowH = sub === 2 ? 96 : 60
  cols.forEach((col, k) => {
    const x = X0 + k * (cw + gap)
    c.fillStyle = p.s[col.color] ?? p.s['--other']
    c.fillRect(x, 214, cw, 8)
    c.font = sans(900, 28)
    text(c, nameFit(c, col.label, cw), x, 260, sans(900, 28), p.ink)
    col.facts.forEach((f, j) => {
      const fx = x + (j % sub) * (cw / sub)
      const fy = 300 + Math.floor(j / sub) * rowH
      text(c, f.k, fx, fy, sans(700, 16), p.ink2)
      valueWithUnit(c, f.v, f.u, fx, fy + px + 6, px, p, cw / sub - (f.u ? 50 : 12))
    })
  })
}

/** ranking：6 位以下があれば 2 段組み。棒の長さは全体の 1 位を基準にそろえる */
function ranking(c: CanvasRenderingContext2D, m: CardModel, p: Pal) {
  c.font = sans(700, 24)
  text(c, fit(c, m.subject ?? '', 520), X1, 186, sans(700, 24), p.ink2, 'right')
  const mx = Math.max(1, ...m.rows.map((r) => r.n))
  if (m.rows.length <= 5) return bars(c, m, p, X0, 226, X1 - X0, 72, 0, mx)
  const w = (X1 - X0 - 56) / 2
  bars(c, { ...m, rows: m.rows.slice(0, 5) }, p, X0, 232, w, 70, 0, mx)
  bars(c, { ...m, rows: m.rows.slice(5) }, p, X0 + w + 56, 232, w, 70, 5, mx)
}

/** replays：1 行 1 動画。タイトルは長いので段組みにせず、チャンネルは色の印と右寄せの名前で示す */
function replays(c: CanvasRenderingContext2D, m: CardModel, p: Pal) {
  c.font = sans(700, 24)
  text(c, fit(c, m.subject ?? '', 520), X1, 186, sans(700, 24), p.ink2, 'right')
  if (!m.rows.length) {
    text(c, '2 回以上見た動画はありません', X0, 300, sans(700, 28), p.ink2)
    return
  }
  // 5 本以下なら行を広く、文字も大きく
  const roomy = m.rows.length <= 5
  const rowH = roomy ? 70 : 37.5
  const px = roomy ? 28 : 22
  const y0 = roomy ? 262 : 240
  m.rows.forEach((r, k) => {
    const y = y0 + k * rowH
    text(c, String(k + 1), X0 + 24, y, dot(px), p.ink3, 'right')
    c.fillStyle = p.s[r.color] ?? p.s['--other']
    c.fillRect(X0 + 40, y - px * 0.72, 8, px * 0.8)
    // 回数 → チャンネル名 → 残りの幅にタイトル、の順に右から場所を取る
    c.font = dot(px)
    const nw = c.measureText(fmt(r.n)).width
    text(c, fmt(r.n), X1 - px * 0.9, y, dot(px), p.ink, 'right')
    text(c, '回', X1, y, sans(700, Math.round(px * 0.7)), p.ink2, 'right')
    const subX = X1 - px * 0.9 - nw - 24
    let sw = 0
    if (r.sub) {
      c.font = sans(400, px - 6)
      const sub = nameFit(c, r.sub, 240)
      sw = c.measureText(sub).width
      text(c, sub, subX, y, sans(400, px - 6), p.ink2, 'right')
    }
    c.font = sans(700, px)
    text(c, fit(c, r.label, subX - sw - 24 - (X0 + 60)), X0 + 60, y, sans(700, px), p.ink)
  })
}

/** 2 行に折り返す（日本語は単語の区切りがないので文字単位）。2 行目に入りきらない分は「…」 */
function wrap2(c: CanvasRenderingContext2D, s: string, max: number): string[] {
  if (c.measureText(s).width <= max) return [s]
  let k = 1
  while (k < s.length && c.measureText(s.slice(0, k + 1)).width <= max) k++
  // 英単語の途中で切らないよう、近くに空白があればそこで折り返す
  const sp = s.lastIndexOf(' ', k)
  if (sp > k * 0.6) k = sp + 1
  return [s.slice(0, k).trimEnd(), fit(c, s.slice(k).trimStart(), max)]
}

/** replaysBy：1 チャンネル 1 列、各列に上位 5 本。タイトルは 2 行まで */
function replayCols(c: CanvasRenderingContext2D, m: CardModel, p: Pal) {
  c.font = sans(700, 24)
  text(c, m.subject ?? '', X1, 186, sans(700, 24), p.ink2, 'right')
  const cols = m.cols ?? []
  const gap = 36
  const cw = (X1 - X0 - gap * (cols.length - 1)) / cols.length
  const px = cols.length <= 2 ? 20 : 18
  const lh = px + 5
  const rowH = 60
  cols.forEach((col, k) => {
    const x = X0 + k * (cw + gap)
    c.fillStyle = p.s[col.color] ?? p.s['--other']
    c.fillRect(x, 212, cw, 8)
    c.font = sans(900, 26)
    text(c, nameFit(c, col.label, cw), x, 254, sans(900, 26), p.ink)
    const rows = col.rows ?? []
    rows.forEach((r, j) => {
      const y = 296 + j * rowH
      text(c, String(j + 1), x, y, dot(px), p.ink3)
      // 回数は 1 行目の右端。タイトルはその左の幅で 2 行まで
      c.font = dot(px)
      const nw = c.measureText(fmt(r.n)).width + px * 0.9
      text(c, fmt(r.n), x + cw - px * 0.9, y, dot(px), p.ink, 'right')
      text(c, '回', x + cw, y, sans(700, Math.round(px * 0.7)), p.ink2, 'right')
      c.font = sans(700, px)
      const tx = x + px + 8
      wrap2(c, r.label, x + cw - nw - 14 - tx).forEach((line, li) => text(c, line, tx, y + li * lh, sans(700, px), p.ink))
    })
    if (rows.length < 5) {
      const msg = rows.length ? '2 回以上見た動画はここまで' : '2 回以上見た動画はありません'
      text(c, msg, x, 296 + rows.length * rowH, sans(400, 16), p.ink3)
    }
  })
}

function heat(c: CanvasRenderingContext2D, m: CardModel, p: Pal) {
  const h = m.heat ?? []
  const bin = binner(h.flat())
  const x = X0 + 40
  const y = 230
  const cw = (X1 - x) / 24
  const ch = 44
  h.forEach((row, wd) => {
    text(c, WDS[wd], X0 + 8, y + wd * ch + 30, sans(700, 20), p.ink2)
    row.forEach((n, hr) => {
      c.fillStyle = p.q[bin(n)]
      c.fillRect(x + hr * cw + 2, y + wd * ch + 2, cw - 4, ch - 4)
    })
  })
  for (const hr of [0, 6, 12, 18, 23]) text(c, `${hr}時`, x + hr * cw + cw / 2, y + 7 * ch + 26, dot(18), p.ink3, 'center')
  // 右上：補足
  m.facts.forEach((f, k) => text(c, `${f.k}：${f.v}`, X1, 140 + k * 40, sans(700, 22), p.ink2, 'right'))
}

/** url：右下に出す URL。空文字なら出さない（OG 画像用） */
export async function drawCard(canvas: HTMLCanvasElement, m: CardModel, theme: 'light' | 'dark', url = siteUrl()): Promise<void> {
  await loadFonts(m)
  const p = PALETTE[theme]
  canvas.width = CARD_W
  canvas.height = CARD_H
  const c = canvas.getContext('2d')!
  c.textBaseline = 'alphabetic'
  frame(c, m, p, url)
  switch (m.kind) {
    case 'year':
      facts(c, m, p, X0, 270, 270, 2, 150, 56)
      text(c, 'よく見たチャンネル', 640, 250, sans(700, 20), p.ink2)
      bars(c, { ...m, rows: m.rows }, p, 640, 266, X1 - 640, 64)
      break
    case 'top5':
      bars(c, m, p, X0, 226, X1 - X0, 72)
      break
    case 'rhythm':
      heat(c, m, p)
      break
    case 'compare':
      columns(c, m, p)
      break
    case 'ranking':
      ranking(c, m, p)
      break
    case 'replays':
      replays(c, m, p)
      break
    case 'replaysBy':
      replayCols(c, m, p)
      break
    case 'encounter':
      text(c, m.subject ?? '', X0, 290, sans(900, 52), p.ink, 'left', X1 - X0)
      facts(c, m, p, X0, 390, (X1 - X0) / 4, 4, 0, 52)
      break
  }
}
