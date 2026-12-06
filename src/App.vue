<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { useDataset } from './composables/useDataset'
import { useTheme } from './composables/useTheme'
import Gate from './components/gate/Gate.vue'
import LinkMenu from './components/LinkMenu.vue'

// 結果ページ（グラフ一式で大きい）はファイルを読み終えてから読み込む
const ResultPage = defineAsyncComponent(() => import('./components/result/ResultPage.vue'))
const { status, dataset, reset } = useDataset()
const { toggle, isDark } = useTheme()
</script>

<template>
  <div class="topbar">
    <span class="logo">視聴履歴分析</span>
    <span class="spacer" />
    <button v-if="dataset" type="button" class="ghost" @click="reset">別のファイルを読む</button>
    <button type="button" class="ghost" :aria-label="isDark() ? 'ライトテーマにする' : 'ダークテーマにする'" @click="toggle">
      {{ isDark() ? 'ライト' : 'ダーク' }}
    </button>
    <LinkMenu />
  </div>
  <ResultPage v-if="status === 'ready' && dataset" :key="dataset.meta.fileName + dataset.tm.length" :ds="dataset" />
  <Gate v-else />
</template>

<style scoped>
.topbar {
  display: flex;
  gap: 8px;
  align-items: center;
  max-width: 1080px;
  margin: 0 auto;
  padding: 14px 24px 0;
}
.logo {
  font-weight: 900;
  font-size: 15px;
  white-space: nowrap;
}
.spacer {
  flex: 1;
}
.ghost {
  border: 1px solid var(--line);
  background: var(--surface-1);
  border-radius: 6px;
  padding: 5px 12px;
  font-size: 13px;
  color: var(--text-secondary);
  white-space: nowrap;
}
.ghost:hover {
  color: var(--text-primary);
  border-color: var(--text-tertiary);
}
/* 幅 360px の端末でもロゴとボタン 3 つ（リンクはアイコンのみ）が 1 行に収まるように、本文と同じ余白にそろえ、間隔とボタンの左右余白を詰める */
@media (max-width: 560px) {
  .topbar {
    gap: 6px;
    padding: 12px 14px 0;
  }
  .ghost {
    padding: 5px 8px;
  }
}
</style>
