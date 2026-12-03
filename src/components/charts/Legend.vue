<script setup lang="ts">
defineProps<{ items: { name: string; color: string }[] }>()
</script>

<template>
  <div v-if="items.length > 1" class="legend">
    <span v-for="it in items" :key="it.name"><i class="sw" :style="{ background: `var(${it.color})` }" />{{ it.name }}</span>
  </div>
</template>

<style scoped>
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  font-size: 12.5px;
  color: var(--text-secondary);
  margin-top: 10px;
}
span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
