<script setup lang="ts">
// スマホで長い一覧を途中で畳んだときの「続きを表示」。畳む側（親の CSS）と同じく 560px 以下でだけ見える
defineProps<{ rest: number }>()
defineEmits<{ click: [] }>()
</script>

<template>
  <button type="button" class="more" @click="$emit('click')">もっと見る（あと {{ rest }} 件）</button>
</template>

<style scoped>
.more {
  display: none;
}
@media (max-width: 560px) {
  .more {
    display: block;
    width: 100%;
    margin-top: 12px;
    padding: 7px 0;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--surface-1);
    color: var(--text-secondary);
    font-size: 13px;
    font-weight: 700;
  }
}
</style>
