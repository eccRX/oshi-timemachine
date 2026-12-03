import { defineConfig, loadEnv, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// index.html の %SITE_URL% を VITE_SITE_URL（末尾 / つき）に置き換える。
// 未設定のときは空文字になり、OG 画像などは相対 URL のまま（SNS のプレビューには出ない）
function siteUrl(url: string | undefined): Plugin {
  return {
    name: 'site-url',
    transformIndexHtml(html, ctx) {
      if (!url && !ctx.server) console.warn('\n[site-url] VITE_SITE_URL が未設定です。OG／canonical が相対 URL になります\n')
      return html.replaceAll('%SITE_URL%', url ? url.replace(/\/?$/, '/') : '/')
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [vue(), tailwindcss(), siteUrl(env.VITE_SITE_URL)],
    // assetsInlineLimit 0：小さいフォントの切片を data: URL で CSS に埋め込まない。
    // 埋め込むと CSP の font-src 'self' に弾かれ、CSS も数百 KB に膨らむ
    build: { target: 'es2022', assetsInlineLimit: 0 },
    worker: { format: 'es' },
  }
})
