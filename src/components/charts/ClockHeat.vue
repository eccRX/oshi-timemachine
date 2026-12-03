<script setup lang="ts">
import { computed } from 'vue'
import { WD, binner, fmt, tipA } from '../../core/format'
import RampLegend from './RampLegend.vue'

/** heat[曜日 0=月][時 0..23] */
const props = defineProps<{ heat: number[][] }>()
const rows = computed(() => {
  const bin = binner(props.heat.flat())
  return props.heat.map((row, w) => ({
    w: WD[w],
    cells: row.map((n, h) => ({ q: bin(n), tip: `<b>${WD[w]}曜 ${h}:00–${h}:59</b><br>${fmt(n)} 回` })),
  }))
})
</script>

<template>
  <div>
    <div class="clock" role="img" aria-label="曜日×時間帯の視聴">
      <div />
      <div v-for="h in 24" :key="h" class="hl">{{ (h - 1) % 3 === 0 ? h - 1 : '' }}</div>
      <template v-for="r in rows" :key="r.w">
        <div class="wl">{{ r.w }}</div>
        <div v-for="(c, h) in r.cells" :key="h" class="c" :style="{ background: `var(--q${c.q})` }" v-bind="tipA(c.tip)" />
      </template>
    </div>
    <RampLegend />
  </div>
</template>

<style scoped>
.clock {
  display: grid;
  grid-template-columns: 22px repeat(24, minmax(0, 1fr));
  gap: 3px;
  font-size: 11px;
  color: var(--text-tertiary);
}
.c {
  height: 24px;
  border-radius: 3px;
}
.hl {
  text-align: center;
}
.wl {
  display: flex;
  align-items: center;
}
@media (max-width: 560px) {
  .clock {
    gap: 1px;
  }
  .c {
    height: 18px;
    border-radius: 2px;
  }
}
</style>
