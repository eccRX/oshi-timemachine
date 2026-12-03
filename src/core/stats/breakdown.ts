import { AGENCIES } from '../classify/agency'
import { GENRES } from '../classify/genre'
import { LANGS } from '../classify/lang'
import type { Ctx } from './select'

export interface Breakdown {
  /** GENRES の index（コミュニティ投稿を含むので A を使う） */
  genres: number[]
  /** index 0 = 個人勢・その他、i+1 = AGENCIES[i] */
  agencies: number[]
  /** LANGS の index（タイトルが残っている動画だけ） */
  langs: number[]
}

export function computeBreakdown(ctx: Ctx): Breakdown {
  const { ds, A, W } = ctx
  const genres = new Array<number>(GENRES.length).fill(0)
  const agencies = new Array<number>(AGENCIES.length + 1).fill(0)
  const langs = new Array<number>(LANGS.length).fill(0)
  for (const i of A) genres[ds.g[i]]++
  for (const i of W) {
    const c = ds.c[i]
    if (c >= 0) agencies[ds.channels[c].agency + 1]++
    const v = ds.v[i]
    if (v >= 0 && ds.videos[v].title) langs[ds.videos[v].lang]++
  }
  return { genres, agencies, langs }
}
