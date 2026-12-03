<script setup lang="ts">
// 期間の軌道：1 年を 1 駅として描く。年の絞り込みも兼ね、右側には選択中のチャンネルを出す
import { fmt } from '../../core/format'
import { useResult } from '../../composables/useFilter'

const { d, f, isAll, yearCount, toggleYear, allYears, toggleSel, chName } = useResult()
</script>

<template>
  <nav class="rail" aria-label="期間とチャンネルの絞り込み">
    <div class="inner">
      <span class="lab">期間</span>
      <button type="button" class="all" :aria-pressed="isAll" @click="allYears">全期間</button>
      <ol class="track">
        <li v-for="y in d.years" :key="y">
          <button type="button" class="stn" :aria-pressed="!isAll && f.years.has(y)" :class="{ on: f.years.has(y) }" @click="toggleYear(y)">
            <span class="y">{{ y }}</span>
            <i class="pin" aria-hidden="true" />
            <span class="n dot">{{ fmt(yearCount.get(y) ?? 0) }}</span>
          </button>
        </li>
      </ol>
      <span class="sep" />
      <span class="lab">チャンネル</span>
      <template v-if="f.sel.length">
        <span v-for="c in f.sel" :key="c" class="sel">
          <i class="sw" :style="{ background: `var(${f.slot.get(c)})` }" />
          <span class="nm">{{ chName(c) }}</span>
          <button type="button" :aria-label="`${chName(c)}を外す`" @click="toggleSel(c)">×</button>
        </span>
      </template>
      <a v-else class="pick" href="#pick">チャンネルを選ぶ</a>
    </div>
  </nav>
</template>

<style scoped>
.rail {
  position: sticky;
  top: 0;
  z-index: 20;
  background: color-mix(in srgb, var(--bg) 92%, transparent);
  backdrop-filter: blur(6px);
  border-bottom: 1px solid var(--line);
}
.inner {
  max-width: 1080px;
  margin: 0 auto;
  padding: 8px 24px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
}
.lab {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-tertiary);
}
.all {
  border: 1px solid var(--line);
  background: var(--surface-1);
  border-radius: 999px;
  padding: 3px 12px;
  font-size: 13px;
}
.all[aria-pressed='true'] {
  background: var(--text-primary);
  color: var(--surface-1);
  border-color: var(--text-primary);
}
.track {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  position: relative;
}
/* 軌道の線 */
.track::before {
  content: '';
  position: absolute;
  left: 22px;
  right: 22px;
  top: 50%;
  height: 3px;
  margin-top: -1.5px;
  background: var(--text-tertiary);
  border-radius: 2px;
}
.stn {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 1px;
  min-width: 64px;
  padding: 0 4px;
  border: 0;
  background: none;
  line-height: 1.1;
}
.y {
  font-size: 13px;
  font-weight: 700;
  color: var(--text-secondary);
}
.n {
  font-size: 11px;
  color: var(--text-tertiary);
}
.pin {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 3px solid var(--text-tertiary);
  background: var(--bg);
  transition: background 0.12s, border-color 0.12s;
}
.stn.on .pin {
  border-color: var(--text-primary);
  background: var(--text-primary);
}
.stn.on .y {
  color: var(--text-primary);
}
.stn:hover .pin {
  border-color: var(--stamp);
}
.sep {
  width: 1px;
  height: 26px;
  background: var(--line);
}
.sel {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 180px;
  border: 1px solid var(--line);
  background: var(--surface-1);
  border-radius: 999px;
  padding: 2px 4px 2px 10px;
  font-size: 13px;
}
.sel .nm {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sel button {
  border: 0;
  background: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  color: var(--text-tertiary);
}
.sel button:hover {
  background: var(--surface-2);
  color: var(--text-primary);
}
.pick {
  font-size: 13px;
  text-decoration: underline;
  text-underline-offset: 3px;
  color: var(--text-secondary);
}
@media (max-width: 560px) {
  .inner {
    padding: 6px 12px;
  }
  .stn {
    min-width: 52px;
  }
  .sep {
    display: none;
  }
}
</style>
