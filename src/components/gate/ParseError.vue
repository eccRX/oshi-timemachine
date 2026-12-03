<script setup lang="ts">
import type { LoadError } from '../../composables/useDataset'

defineProps<{ error: LoadError }>()

const MESSAGES: Record<LoadError['code'], string> = {
  notTakeout:
    'Google Takeout の視聴履歴ではないようです。watch-history.html／watch-history.json、または Takeout の .zip／.tgz をそのまま選んでください。',
  unknownDateFormat:
    'この言語設定の Takeout はまだ読めません。Takeout で履歴の形式を「JSON」にして書き出し直すと読めます。',
  zipNoHistory:
    'このファイルの中に watch-history が見つかりませんでした。Takeout が複数のファイルに分割されている場合は、ほかのファイルも試してください。見つからないときは「YouTube と YouTube Music」の「履歴」を含めて書き出し直してください。',
  zipUnsupported: 'この圧縮ファイルは読めませんでした（壊れているか、途中までしかダウンロードされていない可能性があります）。展開してから中の watch-history.html を選んでください。',
  empty: '視聴記録が 1 件もありませんでした。',
  internal: '読み込み中に予期しないエラーが起きました：',
}
</script>

<template>
  <div class="err" role="alert">
    <p>
      {{ MESSAGES[error.code] }}<template v-if="error.code === 'internal'">{{ error.detail }}</template>
    </p>
    <template v-if="error.code === 'unknownDateFormat' && error.samples.length">
      <p class="sub">読めなかった日付の例：</p>
      <pre>{{ error.samples.join('\n') }}</pre>
    </template>
  </div>
</template>

<style scoped>
.err {
  margin-top: 16px;
  padding: 12px 14px;
  border-left: 4px solid var(--stamp);
  background: var(--surface-1);
  border-radius: 0 6px 6px 0;
  font-size: 14px;
}
.err p {
  margin: 0;
}
.sub {
  margin-top: 8px !important;
  color: var(--text-secondary);
  font-size: 13px;
}
pre {
  margin: 4px 0 0;
  white-space: pre-wrap;
  font-size: 12px;
  color: var(--text-secondary);
}
</style>
