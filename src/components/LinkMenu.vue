<script setup lang="ts">
// 右上のリンク集（ほかのファンサイトのメニューと同じ内容。このサイト自身は載せない）。
// 幅 360px でもヘッダーが 1 行に収まるよう、560px 以下ではアイコンだけのボタンにする。
import { onBeforeUnmount, ref, watch } from 'vue'

interface SiteLink {
  icon: string
  name: string
  description: string
  url: string
}

const groups: { label: string; links: SiteLink[] }[] = [
  {
    label: 'My Works',
    links: [
      {
        icon: '🔊',
        name: '領国つかさ ボタン',
        description: '非公式ファンサイト',
        url: 'https://ryogoku-btn.tsukasa-oshi.org/all',
      },
      {
        icon: '🧭',
        name: '勢ナビ',
        description: '配信の盛り上がりを可視化',
        url: 'https://sei-nabi.tsukasa-oshi.org/',
      },
      {
        icon: '🖼️',
        name: '領国つかさ イラストまとめ',
        description: '自分が依頼させていただいたイラスト',
        url: 'https://illust-link.tsukasa-oshi.org/',
      },
      {
        icon: '🎵',
        name: '領国つかさプレイヤー',
        description: '歌枠アーカイブからの切り抜き',
        url: 'https://player.tsukasa-oshi.org/',
      },
    ],
  },
  {
    label: 'Tools',
    links: [
      {
        icon: '🛠️',
        name: 'YouTube 配信メモ',
        description: 'Chrome 拡張機能',
        url: 'https://chromewebstore.google.com/detail/youtube-streamnote/ckpdiobabedmbckanoijhoddenjpkjjb',
      },
    ],
  },
  {
    label: 'おすすめ',
    links: [
      {
        icon: '🏆',
        name: '領国つかさ 一周年記念',
        description: '非公式ファンサイト',
        url: 'https://www.tsukasa-kingdom.net/',
      },
      {
        icon: '🏆',
        name: '領国つかさ 二周年記念',
        description: '非公式ファンサイト',
        url: 'https://2nd-aniv.tsukasa-kingdom.net/',
      },
      {
        icon: '⌨️',
        name: 'つかさタイピング',
        description: '非公式タイピングゲーム',
        url: 'https://tsuka-typing.tsukasa-kingdom.net/',
      },
    ],
  },
]

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)

function onPointerDown(e: PointerEvent) {
  if (root.value && !root.value.contains(e.target as Node)) open.value = false
}
function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    open.value = false
    trigger.value?.focus()
  }
}

// 開いている間だけ外側クリックと Esc を拾う
watch(open, (v) => {
  if (v) {
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
  } else {
    document.removeEventListener('pointerdown', onPointerDown)
    document.removeEventListener('keydown', onKeyDown)
  }
})
onBeforeUnmount(() => {
  open.value = false
  document.removeEventListener('pointerdown', onPointerDown)
  document.removeEventListener('keydown', onKeyDown)
})
</script>

<template>
  <div ref="root" class="menu">
    <button
      ref="trigger"
      type="button"
      class="trigger"
      aria-haspopup="true"
      :aria-expanded="open"
      aria-controls="site-links"
      aria-label="リンク"
      @click="open = !open"
    >
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5" />
        <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5" />
      </svg>
      <span class="label">リンク</span>
    </button>
    <nav v-show="open" id="site-links" class="panel" aria-label="関連サイト">
      <section v-for="g in groups" :key="g.label" class="group">
        <h2>{{ g.label }}</h2>
        <a v-for="l in g.links" :key="l.url" :href="l.url" target="_blank" rel="noopener noreferrer" @click="open = false">
          <span class="icon" aria-hidden="true">{{ l.icon }}</span>
          <span class="text">
            <span class="name">{{ l.name }}</span>
            <span class="desc">{{ l.description }}</span>
          </span>
        </a>
      </section>
    </nav>
  </div>
</template>

<style scoped>
.menu {
  position: relative;
  flex: none;
}
.trigger {
  display: flex;
  gap: 5px;
  align-items: center;
  border: 1px solid var(--line);
  background: var(--surface-1);
  border-radius: 6px;
  padding: 5px 12px;
  font-size: 13px;
  color: var(--text-secondary);
  white-space: nowrap;
}
.trigger:hover,
.trigger[aria-expanded='true'] {
  color: var(--text-primary);
  border-color: var(--text-tertiary);
}
/* ボタンの高さを文字ボタンとそろえる */
.trigger svg {
  margin: 2px 0;
}
.panel {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 50;
  width: min(272px, calc(100vw - 28px));
  max-height: min(70vh, 560px);
  overflow-y: auto;
  padding: 6px;
  background: var(--surface-1);
  border: 1px solid var(--line);
  border-radius: 8px;
  box-shadow: 0 10px 30px -10px rgb(0 0 0 / 0.35);
}
.group + .group {
  margin-top: 4px;
  padding-top: 4px;
  border-top: 1px solid var(--line);
}
h2 {
  margin: 0;
  padding: 6px 8px 2px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--text-tertiary);
}
a {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 6px 8px;
  border-radius: 6px;
  color: var(--text-primary);
  text-decoration: none;
}
a:hover,
a:focus-visible {
  background: var(--surface-2);
}
.icon {
  flex: none;
  font-size: 16px;
}
.text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.name {
  font-size: 13px;
  font-weight: 700;
  line-height: 1.35;
}
.desc {
  font-size: 11px;
  line-height: 1.35;
  color: var(--text-tertiary);
}
@media (max-width: 560px) {
  .trigger {
    padding: 5px 7px;
  }
  .label {
    display: none;
  }
}
</style>
