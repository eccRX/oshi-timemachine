import { createApp } from 'vue'
import { inject } from '@vercel/analytics'
import App from './App.vue'
import './style.css'
// フォント定義は大きいので描画を止めないよう別ファイルで後から読む（fonts.css 参照）
void import('./fonts.css')

createApp(App).mount('#app')
// page view だけ。視聴データに関わる自訂事件は送らない（router のない SPA なので inject() を使う）
inject()
