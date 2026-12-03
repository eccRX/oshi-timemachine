<script setup lang="ts">
import { computed } from 'vue'
import { fmt, tipA } from '../../core/format'

export interface HBarRow {
  label: string
  href?: string
  n: number
  color?: string
  chip?: string
  tip: string
}
const props = defineProps<{ rows: HBarRow[]; unit?: string }>()
const max = computed(() => Math.max(1, ...props.rows.map((r) => r.n)))
</script>

<template>
  <p v-if="!rows.length" class="empty">この条件では記録がありません。</p>
  <ol v-else class="hb">
    <li v-for="(r, i) in rows" :key="i" v-bind="tipA(r.tip)">
      <span class="rk">{{ i + 1 }}</span>
      <span class="nm">
        <span class="t">
          <a v-if="r.href" :href="r.href" target="_blank" rel="noopener">{{ r.label }}</a>
          <template v-else>{{ r.label }}</template>
          <span v-if="r.chip" class="chip">{{ r.chip }}</span>
        </span>
        <span class="tr" :style="{ width: `${(r.n / max) * 100}%`, background: `var(${r.color ?? '--bar'})` }" />
      </span>
      <span class="ct">{{ fmt(r.n) }}{{ unit ?? '' }}</span>
    </li>
  </ol>
</template>

<style scoped>
.hb {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
li {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr) auto;
  gap: 4px 10px;
  align-items: center;
}
.rk {
  color: var(--text-tertiary);
  font-size: 12px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.nm {
  min-width: 0;
}
.t {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 14px;
}
.t a {
  color: inherit;
  text-decoration: none;
}
.t a:hover {
  text-decoration: underline;
}
.tr {
  display: block;
  height: 8px;
  border-radius: 0 4px 4px 0;
  margin-top: 3px;
  min-width: 2px;
}
.ct {
  font-size: 13px;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
</style>
