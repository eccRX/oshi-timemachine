<script setup lang="ts">
// 集計の対象：ショートと、ほとんど見ていないチャンネルは初期状態で除く。ここで加え直したり、しきい値を変えたりできる
import { computed } from 'vue'
import { MIN_VIEWS_CHOICES } from '../../core/derive'
import { fmt } from '../../core/format'
import { useResult } from '../../composables/useFilter'

const { scope, setScope, indexFor } = useResult()
// ショートの件数は「除いた場合にいくつ減るか」を常に示す（含めているときも同じ数を出す）
const shorts = computed(() => indexFor({ shorts: false, minViews: 0 }).hidden.shorts)
const minor = computed(() => indexFor({ shorts: scope.shorts, minViews: scope.minViews }).hidden)
</script>

<template>
  <section class="scope" aria-labelledby="h-scope">
    <h2 id="h-scope" class="lab">集計の対象</h2>
    <label class="opt">
      <input type="checkbox" :checked="scope.shorts" @change="setScope('shorts', ($event.target as HTMLInputElement).checked)" />
      <span class="t">ショートも数える</span>
      <span class="n">タイトルに #shorts が付いた {{ fmt(shorts) }} 回</span>
    </label>
    <fieldset class="opt">
      <legend class="t">見た回数が少ないチャンネルを除く</legend>
      <div class="seg">
        <label v-for="v in MIN_VIEWS_CHOICES" :key="v" :class="{ on: scope.minViews === v }">
          <input type="radio" name="min-views" :value="v" :checked="scope.minViews === v" @change="setScope('minViews', v)" />
          {{ v ? `${v} 回未満` : '除かない' }}
        </label>
      </div>
      <span class="n">
        {{ scope.minViews ? `全期間で ${scope.minViews} 回未満の ${fmt(minor.minorChannels)} チャンネル・${fmt(minor.minorViews)} 回を除いています` : 'すべてのチャンネルを数えています' }}
      </span>
    </fieldset>
  </section>
</template>

<style scoped>
.scope {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 18px;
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
  align-items: center;
  gap: 4px 8px;
  margin: 0;
  padding: 0;
  border: 0;
  cursor: pointer;
  font-size: 13.5px;
}
fieldset.opt {
  cursor: default;
}
.opt > input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--text-primary);
}
.t {
  float: left;
  padding: 0;
  font-weight: 700;
}
.n {
  font-size: 12px;
  color: var(--text-tertiary);
}
/* しきい値は区切りボタン風のラジオ */
.seg {
  display: inline-flex;
  border: 1px solid var(--line);
  border-radius: 6px;
  overflow: hidden;
}
.seg label {
  position: relative;
  padding: 3px 9px;
  font-size: 12.5px;
  color: var(--text-secondary);
  cursor: pointer;
  white-space: nowrap;
}
.seg label + label {
  border-left: 1px solid var(--line);
}
.seg label.on {
  background: var(--text-primary);
  color: var(--surface-1);
  font-weight: 700;
}
.seg input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.seg label:has(input:focus-visible) {
  outline: 2px solid var(--stamp);
  outline-offset: -2px;
}
@media (max-width: 560px) {
  .scope {
    flex-direction: column;
    align-items: flex-start;
  }
  /* 説明は次の行にまわし、チェックボックスの幅だけ字下げする */
  label.opt .n {
    flex-basis: 100%;
    padding-left: 24px;
  }
  fieldset.opt .n {
    flex-basis: 100%;
  }
}
</style>
