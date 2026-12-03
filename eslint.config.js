import globals from 'globals'
import pluginJs from '@eslint/js'
import tseslint from 'typescript-eslint'
import pluginVue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'
import eslintConfigPrettier from 'eslint-config-prettier'

/** @type {import('eslint').Linter.Config[]} */
export default [
  { ignores: ['dist/**', 'node_modules/**', 'public/**', 'tests/fixtures/**', '**/*.d.ts', '.superpowers/**'] },
  {
    files: ['**/*.{js,mjs,cjs,ts,vue}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node, ...globals.worker } },
  },
  pluginJs.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: { parser: vueParser, parserOptions: { parser: tseslint.parser } },
    rules: {
      // 用途が 1 つのコンポーネントは 1 語の名前でもよい
      'vue/multi-word-component-names': 'off',
      // v-html は Tooltip 以外で禁止（Tooltip.vue の中だけ個別に disable）
      'vue/no-v-html': 'error',
    },
  },
  eslintConfigPrettier,
]
