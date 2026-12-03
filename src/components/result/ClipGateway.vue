<script setup lang="ts">
// 切り抜きから見始めたチャンネル（推定）。全期間で計算し、絞り込みでは変わらない
import { computed } from 'vue'
import { clipGateway } from '../../core/stats/clipGateway'
import { dJP, fmt } from '../../core/format'
import { useResult } from '../../composables/useFilter'
import Card from '../ui/Card.vue'
import SectionHead from '../ui/SectionHead.vue'

const { ds, d, g, ctx, colorOf, chName, chHref, vTitle, vHref } = useResult()
const rows = computed(() =>
  clipGateway(ctx.value).map((x) => ({
    ...x,
    first: dJP(d.DI[g.value.chRecs[x.c][0]]),
    clipDay: dJP(d.DI[x.clipI]),
    v: ds.v[x.clipI],
    total: g.value.chTotal[x.c],
  })),
)
</script>

<template>
  <section aria-labelledby="h-clip">
    <SectionHead
      id="h-clip"
      title="切り抜きから見始めたチャンネル"
      sub="本人のチャンネルを初めて見る前の180日以内に、その名前が入った切り抜きを見ていたもの。全期間の記録で判定し、期間やチャンネルの絞り込みでは変わりません"
    >
      <span class="est">推定</span>
    </SectionHead>
    <Card>
      <p v-if="!rows.length" class="empty">該当するチャンネルは見つかりませんでした。</p>
      <ol v-else class="gw">
        <li v-for="x in rows" :key="x.c" :style="{ borderLeftColor: `var(${colorOf(x.c)})` }">
          <div class="who">
            <a v-if="chHref(x.c)" :href="chHref(x.c)" target="_blank" rel="noopener">{{ chName(x.c) }}</a>
            <span v-else>{{ chName(x.c) }}</span>
            <span class="meta">初回 {{ x.first }}・全期間 {{ fmt(x.total) }} 回</span>
          </div>
          <div class="via">
            <span class="gap dot">{{ x.gapDays }} 日前</span>
            <span class="clip">
              <a v-if="vHref(x.v)" :href="vHref(x.v)" target="_blank" rel="noopener">{{ vTitle(x.v) }}</a>
              <span class="meta">{{ chName(x.clipC) }}・{{ x.clipDay }}</span>
            </span>
          </div>
        </li>
      </ol>
    </Card>
  </section>
</template>

<style scoped>
.est {
  font-size: 11px;
  border: 1px solid var(--stamp);
  color: var(--stamp);
  border-radius: 4px;
  padding: 1px 6px;
  font-weight: 700;
}
.gw {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 12px;
}
li {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  gap: 6px 16px;
  border-left: 4px solid var(--other);
  padding: 4px 0 4px 12px;
}
.who {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.who a,
.who > span:first-child {
  font-weight: 700;
  font-size: 14.5px;
}
.meta {
  font-size: 12px;
  color: var(--text-tertiary);
}
.via {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}
.gap {
  font-size: 14px;
  color: var(--text-secondary);
}
.clip {
  display: flex;
  flex-direction: column;
  min-width: 0;
  font-size: 13.5px;
}
.clip a {
  overflow-wrap: anywhere;
}
@media (max-width: 700px) {
  li {
    grid-template-columns: 1fr;
  }
}
</style>
