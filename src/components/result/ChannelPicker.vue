<script setup lang="ts">
import { computed, ref } from 'vue'
import { topK } from '../../core/derive'
import { fmt } from '../../core/format'
import type { Stats } from '../../core/stats'
import { MAX_SEL, useResult } from '../../composables/useFilter'
import { unitFor, watchedUnits } from '../../core/stats/units'
import SectionHead from '../ui/SectionHead.vue'
import UnitButtons from './UnitButtons.vue'

const props = defineProps<{ s: Stats }>()
const { ds, g, f, toggleSel, clearSel, selectMany, setFilterOnly, chName } = useResult()

// 全員見ているグループは、ボタン 1 つでメンバーをまとめて選べる
const active = computed(() => unitFor(f.sel, watchedUnits(ds).map((u) => ({ ...u, chs: u.chs.filter((c) => g.value.chTotal[c] > 0) }))))
const skipped = ref(0)
function pickUnit(chs: number[], _name: string, n: number) {
  selectMany(chs)
  skipped.value = n
}

// 選んだ期間の上位 20 件に、選択中だが上位 20 に入っていないものを加える
const list = computed(() => {
  const top = topK(props.s.cc, 20)
  return [...top, ...f.sel.filter((c) => !top.includes(c))]
})
</script>

<template>
  <section id="pick" aria-labelledby="h-pick">
    <SectionHead id="h-pick" title="チャンネルを選ぶ" :sub="`選んだ期間の上位 20 チャンネルから最大 ${MAX_SEL} つまで。選ぶと下に比較が表示されます`" />
    <UnitButtons class="units" :max="MAX_SEL" :active="active" @pick="pickUnit" />
    <p v-if="skipped" class="skip">{{ skipped }} チャンネルは集計の対象外（見た回数が少ない、など）なので選んでいません。</p>
    <div class="picker">
      <button
        v-for="c in list"
        :key="c"
        type="button"
        class="pk"
        :aria-pressed="f.sel.includes(c)"
        :disabled="!f.sel.includes(c) && f.sel.length >= MAX_SEL"
        @click="toggleSel(c)"
      >
        <i v-if="f.sel.includes(c)" class="sw" :style="{ background: `var(${f.slot.get(c)})` }" />
        <i v-else class="ring" />
        <span class="n">{{ chName(c) }}</span>
        <small class="dot">{{ fmt(s.cc[c] ?? 0) }}</small>
      </button>
    </div>
    <div class="ctl">
      <label>
        <input type="checkbox" :checked="f.filterOnly" @change="setFilterOnly(($event.target as HTMLInputElement).checked)" />
        選んだチャンネルだけでページ全体を集計する
      </label>
      <button type="button" class="ghost" :disabled="!f.sel.length" @click="((skipped = 0), clearSel())">選択をクリア</button>
    </div>
  </section>
</template>

<style scoped>
.units {
  margin-bottom: 10px;
}
.skip {
  margin: -4px 0 10px;
  font-size: 12.5px;
  color: var(--text-tertiary);
}
.picker {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.pk {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: 260px;
  border: 1px solid var(--line);
  background: var(--surface-1);
  border-radius: 999px;
  padding: 5px 12px 5px 10px;
  font-size: 13.5px;
}
.pk[aria-pressed='true'] {
  border-color: var(--text-primary);
  box-shadow: inset 0 0 0 1px var(--text-primary);
}
.pk:disabled {
  opacity: 0.45;
  cursor: default;
}
.n {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
small {
  color: var(--text-tertiary);
  font-size: 11.5px;
}
.ring {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1.5px solid var(--text-tertiary);
  flex: none;
}
.ctl {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 18px;
  margin-top: 14px;
  font-size: 13.5px;
  color: var(--text-secondary);
}
label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}
input {
  accent-color: var(--text-primary);
  width: 16px;
  height: 16px;
}
.ghost {
  border: 1px solid var(--line);
  background: var(--surface-1);
  border-radius: 6px;
  padding: 4px 12px;
  font-size: 13px;
}
.ghost:disabled {
  opacity: 0.45;
  cursor: default;
}
/* スマホでは長いチャンネル名で 1 行 1 個になりがちなので、2 列にそろえて名前は省略表示 */
@media (max-width: 560px) {
  .picker {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }
  .pk {
    max-width: none;
    min-width: 0;
    gap: 5px;
    padding: 5px 9px 5px 8px;
    font-size: 12.5px;
  }
  .n {
    flex: 1;
    min-width: 0;
    text-align: left;
  }
  small {
    font-size: 10.5px;
  }
}
</style>
