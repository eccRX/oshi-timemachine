import { ref } from 'vue'

// localStorage に保存するのはテーマ設定だけ（視聴データではない）
const KEY = 'oshi-tm:theme'
type Theme = 'light' | 'dark' | 'system'

const read = (): Theme => {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

const theme = ref<Theme>(read())
const apply = () => {
  const r = document.documentElement
  if (theme.value === 'system') delete r.dataset.theme
  else r.dataset.theme = theme.value
}
apply()

export function useTheme() {
  const isDark = () =>
    theme.value === 'dark' || (theme.value === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  function toggle() {
    theme.value = isDark() ? 'light' : 'dark'
    try {
      localStorage.setItem(KEY, theme.value)
    } catch {
      /* シークレットモードなど：今回だけ有効 */
    }
    apply()
  }
  return { theme, isDark, toggle }
}
