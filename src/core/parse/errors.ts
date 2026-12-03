export type ParseErrorCode = 'notTakeout' | 'unknownDateFormat' | 'archive' | 'empty' | 'internal'

/** 解析の失敗。code で画面に出す日本語メッセージが決まる。samples は画面に出すだけで、どこにも送らない */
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
