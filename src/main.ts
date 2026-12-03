import { createApp } from 'vue'
import { inject } from '@vercel/analytics'
import App from './App.vue'
import './style.css'

createApp(App).mount('#app')
// page view だけ。視聴データに関わる自訂事件は送らない（router のない SPA なので inject() を使う）
inject()
