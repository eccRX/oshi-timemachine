<script setup lang="ts">
import { fmt } from '../../core/format'
import { useResult } from '../../composables/useFilter'

const { ds } = useResult()
const m = ds.meta
</script>

<template>
  <footer class="foot">
    <p>
      データ：Google Takeout「YouTube と YouTube Music」の視聴履歴（{{ m.fileName }}）。「視聴回数」は動画を開いた回数で、自動再生やリピートも含まれるため、最後まで見たとは限りません。
    </p>
    <p>
      ジャンル・事務所はタイトルやチャンネル名のキーワードから推定しているため、誤判定があります。「切り抜きから見始めたチャンネル」も推定です。「7日で10回に達した日」は、7日間で10回見た最初の日。
    </p>
    <p>
      時刻はすべて {{ m.tzLabel }} 基準。リンクのない項目（削除された投稿など）{{ fmt(m.skipped.noLink) }} 件は集計に含めていません<template v-if="m.failed.count">。日付を読み取れなかった {{ fmt(m.failed.count) }} 件も除外しています</template>。
    </p>
    <p>ファイルはこのブラウザの中だけで処理しています。ページを閉じるとデータは残りません。</p>
  </footer>
</template>

<style scoped>
.foot {
  color: var(--text-tertiary);
  font-size: 12.5px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
}
p {
  margin: 0 0 6px;
  max-width: 62em;
}
</style>
