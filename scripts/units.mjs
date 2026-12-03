// グループ（事務所・ユニット）の一覧を作る：`node scripts/units.mjs <channels.json>` → src/core/classify/units.ts
// 入力は { channels: [{ id, name, group }] } の JSON。個人勢と、2 チャンネル未満のグループは入れない
import { readFileSync, writeFileSync } from 'node:fs'

const src = process.argv[2]
if (!src) {
  console.error('使い方: node scripts/units.mjs <channels.json>')
  process.exit(1)
}
const { channels } = JSON.parse(readFileSync(src, 'utf8'))
const byGroup = new Map()
for (const c of channels) {
  if (!c.group || /個人勢/.test(c.group) || !/^UC[\w-]{22}$/.test(c.id)) continue
  if (!byGroup.has(c.group)) byGroup.set(c.group, [])
  byGroup.get(c.group).push(c.id)
}
const units = [...byGroup].filter(([, ids]) => ids.length >= 2).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'ja'))
const body = units.map(([name, ids]) => `  { name: ${JSON.stringify(name)}, ids: [\n${ids.map((i) => `    '${i}',`).join('\n')}\n  ] },`).join('\n')
const out = `// scripts/units.mjs が生成するファイル。手で編集しない
// グループ（事務所・ユニット）ごとのチャンネル ID。全員を見ているグループは、比較やシェアでまとめて選べる
export interface Unit {
  name: string
  ids: string[]
}

export const UNITS: Unit[] = [
${body}
]
`
writeFileSync(new URL('../src/core/classify/units.ts', import.meta.url), out)
console.log(`${units.length} グループ、${units.reduce((n, [, ids]) => n + ids.length, 0)} チャンネル`)
for (const [name, ids] of units) console.log(`  ${name}: ${ids.length}`)
