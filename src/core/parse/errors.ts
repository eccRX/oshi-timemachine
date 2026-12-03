export type ParseErrorCode = 'notTakeout' | 'unknownDateFormat' | 'zipNoHistory' | 'zipUnsupported' | 'gzipArchive' | 'empty' | 'internal'

/** 解析失敗。code 決定畫面上顯示的日文訊息；samples 只在畫面上顯示，不送出 */
export class ParseError extends Error {
  readonly code: ParseErrorCode
  readonly samples: string[]

  constructor(code: ParseErrorCode, samples: string[] = [], detail = '') {
    super(detail || code)
    this.name = 'ParseError'
    this.code = code
    this.samples = samples
  }
}
