<script setup lang="ts">
// 日文 IME：不用 v-model（未確定的字會被吞掉），改用 :value + @input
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
