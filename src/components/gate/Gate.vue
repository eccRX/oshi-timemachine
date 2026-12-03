<script setup lang="ts">
import TakeoutGuide from './TakeoutGuide.vue'
import Ticket from './Ticket.vue'
</script>

<template>
  <main class="gate">
    <h1><span>YouTube の</span><span>視聴履歴を、</span><br class="wide" /><span>分析する。</span></h1>
    <p class="intro">
      Google Takeout で書き出した視聴履歴を読み込むと、期間、チャンネル、時間帯ごとの視聴の傾向を集計します。
    </p>
    <Ticket />
    <p class="privacy">
      ファイルはこのブラウザの中だけで読み込みます。サーバーへの送信・保存は一切しません。ページを閉じると消えます。サイトのアクセス数だけは数えていますが、履歴の内容は含まれません。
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
/* 日本語の見出しは文節の区切りでだけ改行する */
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
