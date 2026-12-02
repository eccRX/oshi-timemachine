import type { Phase } from '../core/load'
import type { ParseErrorCode } from '../core/parse/errors'
import type { Dataset } from '../core/types'

export type { Phase }
export type ToWorker = { type: 'parse'; file: File }
export type FromWorker =
  | { type: 'progress'; phase: Phase; ratio: number }
  | { type: 'done'; dataset: Dataset }
  | { type: 'error'; code: ParseErrorCode; detail: string; samples: string[] }
