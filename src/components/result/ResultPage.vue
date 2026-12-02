<script setup lang="ts">
// Task 11 的暫時版：之後由 Task 13／14 換成正式的結果頁
import Ticket from '../gate/Ticket.vue'
import type { Dataset } from '../../core/types'
import { fmt } from '../../core/format'

const props = defineProps<{ ds: Dataset }>()
</script>

<template>
  <main class="result">
    <Ticket compact />
    <p class="meta">
      {{ fmt(props.ds.tm.length) }} 件（スキップ {{ fmt(props.ds.meta.skipped.noLink) }} 件）／チャンネル
      {{ fmt(props.ds.channels.length) }}／動画 {{ fmt(props.ds.videos.length) }}／時刻は {{ props.ds.meta.tzLabel }} 基準
    </p>
  </main>
</template>

<style scoped>
.result {
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px;
}
.meta {
  margin-top: 14px;
  color: var(--text-secondary);
  font-size: 14px;
}
</style>
