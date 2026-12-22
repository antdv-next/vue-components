import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import VueJsxAutoProps from 'vite-plugin-tsx-resolve-types'
import { defineConfig } from 'vitest/config'
import { genListAlias } from './vite.config'

const base = fileURLToPath(new URL('.', import.meta.url))
const vueEntry = resolve(base, 'node_modules/vue/dist/vue.esm-bundler.js')

export default defineConfig({
  plugins: [
    vue(),
    VueJsxAutoProps({
      defaultPropsToUndefined: ['Boolean'],
    }),
    vueJsx(),
  ],
  resolve: {
    alias: [
      { find: /^vue$/, replacement: vueEntry },
      ...genListAlias(),
    ],
  },
})
