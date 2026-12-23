import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { defineConfig } from 'vite'
import dayjsPlugin from 'vite-plugin-dayjs'
import VueJsxAutoProps from 'vite-plugin-tsx-resolve-types'

const base = fileURLToPath(new URL('.', import.meta.url))

/** Every `@v-c/*` import, deep ones included, goes to the sources. */
export function genListAlias() {
  const packages = resolve(base, 'packages')
  return [
    { find: /^@v-c\/([^/]+)$/, replacement: `${packages}/$1/src` },
    { find: /^@v-c\/([^/]+)\/(?:dist\/)?(.+?)(?:\.js)?$/, replacement: `${packages}/$1/src/$2` },
  ]
}

export default defineConfig({
  plugins: [
    dayjsPlugin(),
    vue(),
    vueJsx(),
    VueJsxAutoProps({
      defaultPropsToUndefined: ['Boolean'],
    }),
  ],
  resolve: {
    alias: [
      // Force all packages to use the same Vue instance to avoid reactivity mismatch in tests/dev.
      { find: /^vue$/, replacement: resolve(base, 'node_modules/vue/dist/vue.esm-bundler.js') },
      ...genListAlias(),
    ],
  },
})
