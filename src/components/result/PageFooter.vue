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
      Takeout にはショートかどうかの記録がないため、タイトルに #shorts が付いた動画だけをショートとして扱っています（付いていないショートは通常の動画として数えます）。
    </p>
    <p>
      ジャンル・事務所はタイトルやチャンネル名のキーワードから推定しているため、誤判定があります。「切り抜きから見始めたチャンネル」も推定です。「7日で10回に達した日」は、7日間で10回見た最初の日。
    </p>
    <p>
      時刻はすべて {{ m.tzLabel }} 基準。リンクのない項目（削除された投稿など）{{ fmt(m.skipped.noLink) }} 件、コミュニティ投稿 {{ fmt(m.skipped.posts) }} 件<template v-if="m.skipped.ads">、広告の再生 {{ fmt(m.skipped.ads) }} 件</template>は集計に含めていません<template v-if="m.failed.count">。日付を読み取れなかった {{ fmt(m.failed.count) }} 件も除外しています</template>。
    </p>
    <details v-if="m.failed.samples.length" class="fail">
      <summary>日付を読み取れなかった記録の例</summary>
      <ul>
        <li v-for="(x, k) in m.failed.samples" :key="k">{{ x }}</li>
      </ul>
    </details>
    <p>ファイルはこのブラウザの中だけで処理しています。ページを閉じるとデータは残りません。</p>
    <p>
      アクセス数の集計に Vercel Web Analytics を使っています。Cookie は使わず、ページが開かれたことだけを記録します（履歴の内容は送られません）。
    </p>
    <p>
      表示用のフォントは文字の種類ごとに分けて読み込むため、どの文字範囲のフォントが必要になったかだけはこのサイトのサーバーに伝わります（履歴の内容そのものは送られません）。
    </p>
  </footer>
</template>

<style scoped>
.foot {
  color: var(--text-tertiary);
  font-size: 12.5px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
}
.fail {
  margin: 0 0 6px;
}
.fail summary {
  cursor: pointer;
}
.fail ul {
  overflow-wrap: anywhere;
  margin: 4px 0 0;
  padding: 8px 10px 8px 28px;
  background: var(--surface-2);
  border-radius: 4px;
}
p {
  margin: 0 0 6px;
  max-width: 62em;
}
</style>
