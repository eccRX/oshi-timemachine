<script setup lang="ts">
import TakeoutGuide from './TakeoutGuide.vue'
import Ticket from './Ticket.vue'
</script>

<template>
  <main class="gate">
    <h1><span>推しと過ごした</span><span>時間を、</span><br class="wide" /><span>さかのぼる。</span></h1>
    <p class="intro">
      YouTube の視聴履歴（Google Takeout）を読み込むと、いつ、だれを、どれくらい見ていたかをふりかえれます。
    </p>
    <Ticket />
    <p class="privacy">
      ファイルはこのブラウザの中だけで読み込みます。サーバーへの送信・保存は一切しません。ページを閉じると消えます。
    </p>
    <TakeoutGuide />
  </main>
</template>

<style scoped>
.gate {
  max-width: 1080px;
  margin: 0 auto;
  padding: 40px 24px 80px;
}
h1 {
  margin: 0;
  font-size: clamp(32px, 6vw, 56px);
  line-height: 1.2;
  font-weight: 900;
  letter-spacing: 0.01em;
}
/* 日文標題只在詞組之間換行 */
h1 span {
  display: inline-block;
}
@media (max-width: 719px) {
  .wide {
    display: none;
  }
}
.intro {
  max-width: 34em;
  margin: 18px 0 32px;
  color: var(--text-secondary);
  font-size: 16px;
}
.privacy {
  max-width: 640px;
  margin: 18px 0 22px;
  font-size: 13.5px;
  color: var(--text-secondary);
}
</style>
