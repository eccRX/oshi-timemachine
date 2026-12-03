<script setup lang="ts">
// 集計の対象：ショートと、ほとんど見ていないチャンネルは初期状態で除く。ここで加え直せる
import { computed } from 'vue'
import { MIN_CH_VIEWS } from '../../core/derive'
import { fmt } from '../../core/format'
import { useResult } from '../../composables/useFilter'

const { scope, setScope, indexFor } = useResult()
// 件数は「除いた場合にいくつ減るか」を常に示す（含めているときも同じ数を出す）
const shorts = computed(() => indexFor({ shorts: false, minor: true }).hidden.shorts)
const minor = computed(() => indexFor({ shorts: scope.shorts, minor: false }).hidden)
</script>

<template>
  <section class="scope" aria-labelledby="h-scope">
    <h2 id="h-scope" class="lab">集計の対象</h2>
    <label class="opt">
      <input type="checkbox" :checked="scope.shorts" @change="setScope('shorts', ($event.target as HTMLInputElement).checked)" />
      <span class="t">ショートも数える</span>
      <span class="n">タイトルに #shorts が付いた {{ fmt(shorts) }} 回</span>
    </label>
    <label class="opt">
      <input type="checkbox" :checked="scope.minor" @change="setScope('minor', ($event.target as HTMLInputElement).checked)" />
      <span class="t">{{ MIN_CH_VIEWS }} 回未満のチャンネルも数える</span>
      <span class="n">全期間で {{ MIN_CH_VIEWS }} 回未満しか見ていない {{ fmt(minor.minorChannels) }} チャンネル・{{ fmt(minor.minorViews) }} 回</span>
    </label>
  </section>
</template>

<style scoped>
.scope {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding: 10px 14px;
  border: 1px dashed var(--line);
  border-radius: 8px;
}
.lab {
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  color: var(--text-tertiary);
}
.opt {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 8px;
  cursor: pointer;
  font-size: 13.5px;
}
.opt input {
  align-self: center;
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--text-primary);
}
.t {
  font-weight: 700;
}
.n {
  font-size: 12px;
  color: var(--text-tertiary);
}
@media (max-width: 560px) {
  .scope {
    flex-direction: column;
    align-items: flex-start;
  }
  /* 説明は 2 行目にまわし、チェックボックスの幅だけ字下げする */
  .n {
    flex-basis: 100%;
    padding-left: 24px;
  }
}
</style>
