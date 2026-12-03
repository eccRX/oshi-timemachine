<template>
  <details class="guide">
    <summary>履歴ファイルの取り出しかた</summary>
    <ol>
      <li>
        <a href="https://takeout.google.com/" target="_blank" rel="noopener">takeout.google.com</a> を開く
      </li>
      <li>「選択をすべて解除」を押して、「YouTube と YouTube Music」だけにチェック</li>
      <li>「YouTube のすべてのデータが含まれます」を開いて、「履歴」だけを選ぶ</li>
      <li>（おすすめ）「複数の形式」で、履歴の形式を JSON にする</li>
      <li>エクスポートして、メールで届いた zip を展開し、「YouTube と YouTube Music」→「履歴」フォルダの watch-history.json（または .html）をここへ</li>
    </ol>
    <p class="note">書き出しには数分〜数時間かかることがあります。</p>
  </details>
</template>

<style scoped>
.guide {
  max-width: 640px;
  font-size: 14px;
}
summary {
  cursor: pointer;
  font-weight: 700;
  padding: 6px 0;
}
ol {
  margin: 6px 0 0;
  padding-left: 1.6em;
  color: var(--text-secondary);
}
li {
  padding: 3px 0;
}
li a {
  color: var(--text-primary);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.note {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--text-tertiary);
}
</style>
