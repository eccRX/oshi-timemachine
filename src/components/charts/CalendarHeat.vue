<script setup lang="ts">
import { computed } from 'vue'
import { WD, binner, dJP, fmt, tipA } from '../../core/format'
import RampLegend from './RampLegend.vue'

const props = defineProps<{ dayMap: Map<number, number>; years: number[]; selected?: number }>()
const emit = defineEmits<{ pick: [di: number] }>()

const cell = 12, gap = 3, top = 18, left = 22
const step = cell + gap
const cals = computed(() => {
  const bin = binner(props.dayMap.values())
  return props.years.map((yy) => {
    const d0 = Date.UTC(yy, 0, 1) / 86400000
    const d1 = Date.UTC(yy, 11, 31) / 86400000
    const off = (new Date(d0 * 86400000).getUTCDay() + 6) % 7
    const weeks = Math.ceil((off + d1 - d0 + 1) / 7)
    const cells: { x: number; y: number; di: number; q: number; tip: string }[] = []
    const months: { x: number; m: number }[] = []
    let lastM = -1
    for (let di = d0; di <= d1; di++) {
      const i = di - d0 + off
      const wk = Math.floor(i / 7), wd = i % 7
      const dt = new Date(di * 86400000)
      if (dt.getUTCMonth() !== lastM && (wd === 0 || (dt.getUTCDate() === 1 && wk === 0))) {
        months.push({ x: left + wk * step, m: dt.getUTCMonth() + 1 })
        lastM = dt.getUTCMonth()
      }
      const n = props.dayMap.get(di) ?? 0
      cells.push({ x: left + wk * step, y: top + wd * step, di, q: bin(n), tip: `<b>${dJP(di)}（${WD[wd]}）</b><br>${n ? fmt(n) + ' 回' : '記録なし'}` })
    }
    return { yy, W: left + weeks * step, H: top + 7 * step, cells, months }
  })
})
</script>

<template>
  <div class="cal">
    <div v-for="c in cals" :key="c.yy" class="year">
      <div v-if="years.length > 1" class="yl">{{ c.yy }}</div>
      <div class="scroll">
        <svg :width="c.W" :height="c.H" :viewBox="`0 0 ${c.W} ${c.H}`" role="img" :aria-label="`${c.yy}年の日別視聴`">
          <text v-for="(w, i) in ['月', '水', '金']" :key="w" x="0" :y="top + i * 2 * step + cell - 2">{{ w }}</text>
          <text v-for="m in c.months" :key="m.m" :x="m.x" y="11">{{ m.m }}月</text>
          <rect
            v-for="x in c.cells"
            :key="x.di"
            :x="x.x"
            :y="x.y"
            :width="cell"
            :height="cell"
            rx="2.5"
            :fill="`var(--q${x.q})`"
            :class="{ sel: x.di === selected }"
            v-bind="tipA(x.tip)"
            @click="emit('pick', x.di)"
          />
        </svg>
      </div>
    </div>
    <RampLegend />
  </div>
</template>

<style scoped>
.year {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin-bottom: 8px;
}
.yl {
  width: 40px;
  font-weight: 700;
  font-size: 13px;
  padding-top: 14px;
  color: var(--text-secondary);
}
.scroll {
  overflow-x: auto;
}
rect {
  cursor: pointer;
}
rect.sel {
  stroke: var(--stamp);
  stroke-width: 2;
}
</style>
