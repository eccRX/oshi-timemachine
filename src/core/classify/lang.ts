export const LANGS = ['日本語', '中国語', '英語', '韓国語', 'その他'] as const

// 有假名就算日文（日文標題幾乎都含假名）；只有漢字才算中文
export function titleLang(t: string): number {
  if (/[ぁ-ゟ゠-ヿ]/.test(t)) return 0
  if (/[一-鿿]/.test(t)) return 1
  if (/[가-힯]/.test(t)) return 3
  if (/[A-Za-z]/.test(t)) return 2
  return 4
}
