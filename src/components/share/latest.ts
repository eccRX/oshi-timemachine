// 最新のリクエストの結果だけを採用する非同期ランナー。
// 描画が始まった瞬間に前の結果を捨てる：古い画像（たとえば「チャンネル名を隠す」前の画像）を保存・共有できないようにするため
export interface LatestState<R> {
  result: R | null
  busy: boolean
}

export function createLatest<T, R>(run: (x: T) => Promise<R>, onChange: (s: LatestState<R>) => void) {
  let seq = 0
  return async (x: T) => {
    const my = ++seq
    onChange({ result: null, busy: true })
    try {
      const r = await run(x)
      if (my === seq) onChange({ result: r, busy: false })
    } catch {
      if (my === seq) onChange({ result: null, busy: false })
    }
  }
}
