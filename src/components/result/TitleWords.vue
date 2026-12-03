<script setup lang="ts">
import { computed } from 'vue'
import type { Stats } from '../../core/stats'
import { fmt } from '../../core/format'
import Card from '../ui/Card.vue'
import SectionHead from '../ui/SectionHead.vue'

const props = defineProps<{ s: Stats }>()
const chips = (arr: [string, number][], wrap: (t: string) => string) => {
  const mx = arr.length ? arr[0][1] : 1
  return arr.map(([t, n]) => ({ t: wrap(t), n, size: 12 + 10 * Math.sqrt(n / mx) }))
}
const groups = computed(() => [
  { title: '絵文字', sub: 'タイトルに入っていた絵文字', items: chips(props.s.emoji, (t) => t) },
  { title: '【】の中身', sub: '動画ごとに数える', items: chips(props.s.brackets, (t) => `【${t}】`) },
  { title: 'ハッシュタグ', sub: '', items: chips(props.s.tags, (t) => `#${t}`) },
])
</script>

<template>
  <section aria-labelledby="h-words">
    <SectionHead id="h-words" title="タイトルによく出る言葉" />
    <div class="g">
      <Card v-for="gr in groups" :key="gr.title" :title="gr.title">
        <p v-if="gr.sub" class="ins">{{ gr.sub }}</p>
        <p v-if="!gr.items.length" class="empty">なし</p>
        <div v-else class="tags">
          <span v-for="x in gr.items" :key="x.t" class="tag" :style="{ fontSize: x.size + 'px' }">
            {{ x.t }}<small class="dot">{{ fmt(x.n) }}</small>
          </span>
        </div>
      </Card>
    </div>
  </section>
</template>

<style scoped>
.g {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.g > :last-child {
  grid-column: 1 / -1;
}
.ins {
  margin: -4px 0 10px;
  font-size: 12.5px;
  color: var(--text-tertiary);
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  align-items: baseline;
}
.tag {
  line-height: 1.3;
}
small {
  font-size: 11px;
  color: var(--text-tertiary);
  margin-left: 3px;
}
@media (max-width: 800px) {
  .g {
    grid-template-columns: 1fr;
  }
}
</style>
