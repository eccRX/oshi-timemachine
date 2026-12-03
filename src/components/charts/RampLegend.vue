<template>
  <div class="ramp" aria-hidden="true">
    少 <i v-for="i in 6" :key="i" :style="{ background: `var(--q${i - 1})` }" /> 多
  </div>
</template>

<style scoped>
.ramp {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-tertiary);
  margin-top: 6px;
  justify-content: flex-end;
}
i {
  width: 11px;
  height: 11px;
  border-radius: 2px;
  display: inline-block;
}
</style>
