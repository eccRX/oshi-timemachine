<script setup lang="ts">
// チャンネルの初回視聴の記録。常に全期間で計算する（絞り込みの影響を受けない）
import { computed } from 'vue'
import { channelProfile } from '../../core/stats/profile'
import { dJP, fmt, miJP, tJP } from '../../core/format'
import { useResult } from '../../composables/useFilter'

const props = defineProps<{ c: number }>()
const { ds, d, ctx, chName, vTitle, vHref } = useResult()

interface Row {
  k: string
  v: string
  link?: { text: string; href?: string }
  after?: string
}
const rows = computed<Row[]>(() => {
  const p = channelProfile(ctx.value, props.c)
  if (!p) return []
  const later = (i: number) => `${dJP(d.DI[i])}（初回から ${fmt(d.DI[i] - d.DI[p.first])} 日）`
  const fv = ds.v[p.first]
  return [
    { k: '初めて見た日', v: tJP(ds.tm[p.first]) + (p.fromStart ? '（記録の開始時点ですでに視聴）' : '') },
    { k: '最初の動画', v: '', link: { text: vTitle(fv), href: vHref(fv) } },
    {
      k: 'その直前',
      v: p.before.length
        ? p.before.map((j) => `${chName(ds.c[j])}「${vTitle(ds.v[j]).slice(0, 40)}」`).join(' ← ')
        : '—',
    },
    { k: '7日で10回に達した日', v: p.hook !== null ? later(p.hook) : 'まだ' },
    { k: '100回目', v: p.h100 !== null ? later(p.h100) : `まだ（現在 ${fmt(p.total)} 回）` },
    { k: 'ピーク月', v: p.pkM >= 0 ? `${miJP(p.pkM)}（${fmt(p.pkN)} 回）` : '—' },
    p.topV >= 0
      ? { k: '最も多く見た動画', v: '', link: { text: vTitle(p.topV), href: vHref(p.topV) }, after: `（${fmt(p.topN)} 回）` }
      : { k: '最も多く見た動画', v: '—' },
    { k: '最後に見た日', v: tJP(ds.tm[p.last]) },
  ]
})
</script>

<template>
  <dl class="facts">
    <template v-for="r in rows" :key="r.k">
      <dt>{{ r.k }}</dt>
      <dd>
        {{ r.v }}<a v-if="r.link?.href" :href="r.link.href" target="_blank" rel="noopener">{{ r.link.text }}</a
        ><template v-else-if="r.link">{{ r.link.text }}</template>{{ r.after ?? '' }}
      </dd>
    </template>
  </dl>
</template>

<style scoped>
.facts {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 4px 14px;
  margin: 0;
  font-size: 13px;
}
dt {
  color: var(--text-tertiary);
}
dd {
  margin: 0;
  overflow-wrap: anywhere;
}
dd a {
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>
