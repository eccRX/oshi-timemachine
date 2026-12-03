<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Dataset } from '../../core/types'
import { useFilter } from '../../composables/useFilter'
import Ticket from '../gate/Ticket.vue'
import Tooltip from '../ui/Tooltip.vue'
import YearRail from './YearRail.vue'
import ScopeBar from './ScopeBar.vue'
import SummaryTiles from './SummaryTiles.vue'
import FunCards from './FunCards.vue'
import Trends from './Trends.vue'
import DayMachine from './DayMachine.vue'
import Rhythm from './Rhythm.vue'
import ChannelPicker from './ChannelPicker.vue'
import Compare from './Compare.vue'
import Rankings from './Rankings.vue'
import Succession from './Succession.vue'
import ClipGateway from './ClipGateway.vue'
import WhatWatched from './WhatWatched.vue'
import TitleWords from './TitleWords.vue'
import Explorer from './Explorer.vue'
import PageFooter from './PageFooter.vue'
import ShareDialog from '../share/ShareDialog.vue'

const props = defineProps<{ ds: Dataset }>()
const r = useFilter(props.ds)
const s = computed(() => ('empty' in r.stats.value ? null : r.stats.value))
const filtered = computed(() => r.f.filterOnly && r.f.sel.length > 0)
const sharing = ref(false)
</script>

<template>
  <div class="head">
    <Ticket compact />
  </div>
  <YearRail />
  <main class="result">
    <ScopeBar />
    <p v-if="filtered" class="banner">
      いまは <b>{{ r.f.sel.map(r.chName).join('、') }}</b> だけで集計しています（{{ r.yearsLabel.value }}）。
    </p>
    <p v-if="!s" class="empty card">この条件では記録がありません。</p>
    <template v-else>
      <div class="actions">
        <button type="button" class="share-btn" @click="sharing = true">シェア画像をつくる</button>
      </div>
      <SummaryTiles :s="s" />
      <!-- 並び：だれを見たか → いつ見たか → 何を見たか → 調べるための一覧。
           推しの順位がいちばん知りたいことなので、総数のすぐ後に置く -->
      <Rankings :s="s" />
      <Succession />
      <!-- 順位を見てから選べるように、ランキングの後 -->
      <ChannelPicker :s="s" />
      <Compare v-if="r.f.sel.length" :s="s" />
      <Trends :s="s" />
      <DayMachine :s="s" />
      <Rhythm :s="s" />
      <FunCards :s="s" />
      <ClipGateway />
      <WhatWatched :s="s" />
      <TitleWords :s="s" />
      <Explorer :s="s" />
      <ShareDialog v-model="sharing" :s="s" />
    </template>
    <PageFooter />
  </main>
  <Tooltip />
</template>

<style scoped>
.head {
  max-width: 1080px;
  margin: 0 auto;
  padding: 18px 24px 14px;
}
.result {
  max-width: 1080px;
  margin: 0 auto;
  padding: 20px 24px 80px;
  display: grid;
  /* minmax(0, 1fr)：一覧表など横に長い子要素が列幅を押し広げないように */
  grid-template-columns: minmax(0, 1fr);
  gap: 40px;
}
.actions {
  display: flex;
  justify-content: flex-end;
  margin-bottom: -28px;
}
.share-btn {
  border: 2px solid var(--text-primary);
  background: var(--surface-1);
  border-radius: 999px;
  padding: 6px 18px;
  font-weight: 700;
  font-size: 14px;
}
.share-btn:hover {
  background: var(--text-primary);
  color: var(--surface-1);
}
.banner {
  margin: 0;
  background: var(--surface-2);
  border-left: 4px solid var(--stamp);
  padding: 10px 14px;
  font-size: 13.5px;
  color: var(--text-secondary);
}
.banner b {
  color: var(--text-primary);
}
@media (max-width: 560px) {
  .head,
  .result {
    padding-left: 14px;
    padding-right: 14px;
  }
}
</style>
