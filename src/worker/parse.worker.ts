// 解析在 worker 裡跑：54MB 的檔案在主執行緒解析會讓畫面卡住好幾秒。
// 檔案只在這裡讀，不會送到任何地方。
import { loadFile } from '../core/load'
import { ParseError } from '../core/parse/errors'
import type { FromWorker, ToWorker } from './protocol'

const post = (m: FromWorker, transfer: Transferable[] = []) => self.postMessage(m, { transfer })

self.onmessage = async (e: MessageEvent<ToWorker>) => {
  if (e.data.type !== 'parse') return
  const file = e.data.file
  let last = 0
  try {
    const dataset = await loadFile(file, file.name, (phase, ratio) => {
      // 進度訊息節流，避免每 2,000 筆就觸發主執行緒重繪
      const now = performance.now()
      if (ratio === 0 || ratio === 1 || now - last > 80) {
        last = now
        post({ type: 'progress', phase, ratio })
      }
    })
    post({ type: 'done', dataset }, [dataset.tm.buffer, dataset.v.buffer, dataset.c.buffer, dataset.k.buffer, dataset.g.buffer])
  } catch (err) {
    if (err instanceof ParseError) post({ type: 'error', code: err.code, detail: err.message, samples: err.samples })
    else post({ type: 'error', code: 'internal', detail: String(err), samples: [] })
  }
}
