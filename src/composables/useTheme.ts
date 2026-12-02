import { ref } from 'vue'

// 主題設定是唯一會存進 localStorage 的東西（不是使用者的觀看資料）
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
      /* 無痕模式等：只在這次有效 */
    }
    apply()
  }
  return { theme, isDark, toggle }
}
