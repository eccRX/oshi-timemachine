/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 分享文字與 OG 用的正式網址（未設定時用 location.origin） */
  readonly VITE_SITE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
