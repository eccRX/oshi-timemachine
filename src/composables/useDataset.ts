import { markRaw, ref, shallowRef } from 'vue'
import type { ParseErrorCode } from '../core/parse/errors'
import type { Dataset } from '../core/types'
import type { FromWorker, Phase, ToWorker } from '../worker/protocol'

export interface LoadError {
  code: ParseErrorCode
  detail: string
  samples: string[]
}

// 全站共用一份：資料只存在這個分頁的記憶體裡，重新整理或 reset() 就消失
const status = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const phase = ref<Phase>('read')
const ratio = ref(0)
const error = ref<LoadError | null>(null)
const dataset = shallowRef<Dataset | null>(null)
let worker: Worker | null = null

function stop() {
  worker?.terminate()
  worker = null
}

function load(file: File) {
  stop()
  dataset.value = null
  error.value = null
  status.value = 'loading'
  phase.value = 'read'
  ratio.value = 0
  const w = new Worker(new URL('../worker/parse.worker.ts', import.meta.url), { type: 'module' })
  worker = w
  w.onmessage = (e: MessageEvent<FromWorker>) => {
    if (w !== worker) return
    const m = e.data
    if (m.type === 'progress') {
      phase.value = m.phase
      ratio.value = m.ratio
    } else if (m.type === 'done') {
      dataset.value = markRaw(m.dataset)
      status.value = 'ready'
      stop()
    } else {
      error.value = { code: m.code, detail: m.detail, samples: m.samples }
      status.value = 'error'
      stop()
    }
  }
  w.onerror = (e) => {
    if (w !== worker) return
    error.value = { code: 'internal', detail: e.message || 'worker error', samples: [] }
    status.value = 'error'
    stop()
  }
  w.postMessage({ type: 'parse', file } satisfies ToWorker)
}

function reset() {
  stop()
  dataset.value = null
  error.value = null
  status.value = 'idle'
}

export function useDataset() {
  return { status, phase, ratio, error, dataset, load, reset }
}
