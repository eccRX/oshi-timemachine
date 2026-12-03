// 解析は worker で行う：54MB のファイルをメインスレッドで解析すると、画面が数秒固まるため。
// ファイルはここで読むだけで、どこにも送らない。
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
      // 進捗メッセージを間引き、2,000 件ごとにメインスレッドの再描画が走らないようにする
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
