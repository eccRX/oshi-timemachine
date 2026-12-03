import type { Dataset } from '../types'
import type { Ctx } from './select'

export interface TitleStats {
  tags: [string, number][]
  emoji: [string, number][]
  /** 【】の中身。「異なる動画」の数で数える */
  brackets: [string, number][]
}

const RX_TAG = /#([^\s#【】「」[\]()（）〖〗｜|]+)/g
const RX_EMO = /\p{Extended_Pictographic}/gu
const RX_BR = /[【〖]\s*([^【】〖〗]{1,24}?)\s*[】〗]/g
const NOT_EMOJI = '©®™‼⁉'

interface VideoFeatures {
  tags: string[][]
  emoji: string[][]
  brackets: string[][]
}
const cache = new WeakMap<Dataset, VideoFeatures>()

function features(ds: Dataset): VideoFeatures {
  let f = cache.get(ds)
  if (f) return f
  f = { tags: [], emoji: [], brackets: [] }
  for (const v of ds.videos) {
    const t = v.title ?? ''
    const tags: string[] = []
    for (const m of t.matchAll(RX_TAG)) {
      let s = m[1]
      if (/^\d+$/.test(s) || s.length < 2) continue
      if (/^[\x20-\x7e]+$/.test(s)) s = s.toLowerCase()
      if (!tags.includes(s)) tags.push(s)
    }
    const emoji = [...new Set((t.match(RX_EMO) ?? []).filter((e) => !NOT_EMOJI.includes(e)))]
    const brackets: string[] = []
    for (const m of t.matchAll(RX_BR)) {
      const s = m[1].trim().replace(/\s+/g, ' ')
      if (!s || /[/／|｜]/.test(s) || s.length > 16) continue
      if (!brackets.includes(s)) brackets.push(s)
    }
    f.tags.push(tags)
    f.emoji.push(emoji)
    f.brackets.push(brackets)
  }
  cache.set(ds, f)
  return f
}

const top = (m: Map<string, number>, k: number) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k)

export function computeTitles(ctx: Ctx): TitleStats {
  const { ds, W } = ctx
  const f = features(ds)
  const tags = new Map<string, number>()
  const emo = new Map<string, number>()
  const brs = new Map<string, number>()
  const seen = new Set<number>()
  for (const i of W) {
    const v = ds.v[i]
    if (v < 0 || !ds.videos[v].title) continue
    for (const s of f.tags[v]) tags.set(s, (tags.get(s) ?? 0) + 1)
    for (const s of f.emoji[v]) emo.set(s, (emo.get(s) ?? 0) + 1)
    if (!seen.has(v)) {
      seen.add(v)
      for (const s of f.brackets[v]) brs.set(s, (brs.get(s) ?? 0) + 1)
    }
  }
  return { tags: top(tags, 24), emoji: top(emo, 16), brackets: top(brs, 24) }
}
