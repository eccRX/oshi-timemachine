/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** シェア文と OG に使う本番 URL（未設定なら location.origin） */
  readonly VITE_SITE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
