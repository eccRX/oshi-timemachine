<script setup lang="ts">
// 日本語 IME 対策：v-model だと未確定の文字が消えるので、:value + @input を使う
defineProps<{ modelValue: string; placeholder?: string; label: string }>()
const emit = defineEmits<{ 'update:modelValue': [v: string] }>()
</script>

<template>
  <input
    class="search"
    type="search"
    :value="modelValue"
    :placeholder="placeholder"
    :aria-label="label"
    @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
  />
</template>

<style scoped>
.search {
  width: 100%;
  max-width: 320px;
  border: 1px solid var(--line);
  background: var(--surface-1);
  color: var(--text-primary);
  border-radius: 6px;
  padding: 7px 10px;
  font: inherit;
  font-size: 14px;
}
</style>
