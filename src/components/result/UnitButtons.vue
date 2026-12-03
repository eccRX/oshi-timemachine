<script setup lang="ts">
// グループでまとめて選ぶボタン。所属チャンネルを全員見ているグループだけが出てくる（ちょっとした隠し要素）。
// 選べるのは、いまの集計の対象（scope）に入っているメンバーだけ。対象外になったメンバーの数は skipped で親に知らせる
import { computed } from 'vue'
import { watchedUnits } from '../../core/stats/units'
import { useResult } from '../../composables/useFilter'

const props = defineProps<{ max: number; active?: string }>()
const emit = defineEmits<{ pick: [chs: number[], name: string, skipped: number] }>()
const { ds, g } = useResult()

const units = computed(() =>
  watchedUnits(ds)
    .map((u) => ({ ...u, ok: u.chs.filter((c) => g.value.chTotal[c] > 0) }))
    .filter((u) => u.ok.length >= 2 && u.ok.length <= props.max),
)
</script>

<template>
  <div v-if="units.length" class="units">
    <span class="lab">全員見ているグループ</span>
    <button
      v-for="u in units"
      :key="u.name"
      type="button"
      class="u"
      :aria-pressed="active === u.name"
      @click="emit('pick', u.ok, u.name, u.chs.length - u.ok.length)"
    >
      {{ u.name }}<small class="dot">{{ u.ok.length }}</small>
    </button>
  </div>
</template>

<style scoped>
.units {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
}
.lab {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--text-tertiary);
}
.u {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  border: 1px dashed var(--stamp);
  background: color-mix(in srgb, var(--stamp) 8%, var(--surface-1));
  color: var(--text-primary);
  border-radius: 999px;
  padding: 3px 12px;
  font-size: 13px;
  font-weight: 700;
}
.u[aria-pressed='true'] {
  border-style: solid;
  background: color-mix(in srgb, var(--stamp) 18%, var(--surface-1));
}
small {
  color: var(--text-tertiary);
  font-size: 11.5px;
  font-weight: 400;
}
</style>
