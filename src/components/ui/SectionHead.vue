<script setup lang="ts">
defineProps<{ title: string; sub?: string; id?: string }>()
</script>

<template>
  <header class="sh">
    <h2 :id="id">{{ title }}</h2>
    <p v-if="sub">{{ sub }}</p>
    <slot />
  </header>
</template>

<style scoped>
.sh {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 14px;
  margin: 0 0 12px;
  padding-bottom: 8px;
  border-bottom: 2px solid var(--text-primary);
}
h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
}
p {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary);
}
</style>
