import { describe, expect, it } from 'vitest'
import { createLatest, type LatestState } from '../../src/components/share/latest'

// 外から resolve / reject できる Promise
const deferred = <T>() => {
  let resolve!: (v: T) => void
  let reject!: (e: unknown) => void
  const p = new Promise<T>((a, b) => ((resolve = a), (reject = b)))
  return { p, resolve, reject }
}
const tick = () => new Promise((r) => setTimeout(r, 0))

describe('createLatest', () => {
  it('clears the previous result as soon as a new render starts', async () => {
    const states: LatestState<string>[] = []
    const d1 = deferred<string>()
    const d2 = deferred<string>()
    const jobs = [d1, d2]
    const request = createLatest((i: number) => jobs[i].p, (s) => states.push(s))
    request(0)
    d1.resolve('名前あり')
    await tick()
    expect(states.at(-1)).toEqual({ result: '名前あり', busy: false })
    request(1) // 「チャンネル名を隠す」に切り替えた
    expect(states.at(-1)).toEqual({ result: null, busy: true })
    d2.resolve('名前なし')
    await tick()
    expect(states.at(-1)).toEqual({ result: '名前なし', busy: false })
  })

  it('ignores a render that finishes after a newer one was requested', async () => {
    const states: LatestState<string>[] = []
    const old = deferred<string>()
    const fresh = deferred<string>()
    const jobs = [old, fresh]
    const request = createLatest((i: number) => jobs[i].p, (s) => states.push(s))
    request(0)
    request(1)
    fresh.resolve('新')
    await tick()
    old.resolve('旧')
    await tick()
    expect(states.at(-1)).toEqual({ result: '新', busy: false })
    expect(states.some((s) => s.result === '旧')).toBe(false)
  })

  it('does not stay busy when the render rejects', async () => {
    const states: LatestState<string>[] = []
    const d = deferred<string>()
    const request = createLatest(() => d.p, (s) => states.push(s))
    request(0)
    d.reject(new Error('fonts.load failed'))
    await tick()
    expect(states.at(-1)).toEqual({ result: null, busy: false })
  })
})
