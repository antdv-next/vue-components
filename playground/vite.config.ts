import type { Plugin } from 'vite'
import { globSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { createServer, defineConfig, mergeConfig } from 'vite'
import dayjsPlugin from 'vite-plugin-dayjs'
import { listVaporPackages, vaporVue, vaporVueEntry } from '../scripts/vapor.ts'
import rootConfig, { genListAlias } from '../vite.config.ts'

const root = fileURLToPath(new URL('.', import.meta.url))
const vaporBase = '/vapor/'

/** Packages without components, which work the same in both modes. */
function listPlainPackages() {
  const cwd = fileURLToPath(new URL('../packages', import.meta.url))
  const withComponents = new Set(globSync('*/src/**/*.{vue,tsx}', { cwd }).map(file => file.split(/[\\/]/)[0]))
  return globSync('*/docs/*.stories.vue', { cwd }).map(file => file.split(/[\\/]/)[0]!).filter(name => !withComponents.has(name))
}

/** Stories may carry Markdown notes in a `<docs>` block, which are not shown. */
function ignoreDocsBlocks(): Plugin {
  return {
    name: 'v-c:ignore-docs-blocks',
    transform(_code, id) {
      if (id.includes('?vue&type=docs'))
        return { code: 'export default () => {}', map: null }
    },
  }
}

/**
 * Serves the stage a second time under `/vapor/`, on Vue 3.6 and with every SFC,
 * stories included, compiled for Vapor. It is a dev server of its own because the
 * two need different Vue versions and compilers, but shares the port of the main one.
 */
function vaporStage(): Plugin {
  return {
    name: 'v-c:vapor-stage',
    apply: 'serve',
    async configureServer(server) {
      const vapor = await createServer({
        configFile: false,
        root,
        base: vaporBase,
        cacheDir: `${root}/node_modules/.vite-vapor`,
        appType: 'mpa',
        define: { __VAPOR__: true },
        plugins: [dayjsPlugin(), ignoreDocsBlocks(), vaporVue(), vueJsx()],
        resolve: {
          alias: [{ find: /^vue$/, replacement: vaporVueEntry }, ...genListAlias()],
        },
        server: {
          middlewareMode: true,
          hmr: server.httpServer ? { server: server.httpServer as any } : false,
        },
      })
      server.httpServer?.once('close', () => vapor.close())
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith(vaporBase))
          vapor.middlewares(req, res, next)
        else
          next()
      })
    },
  }
}

export default mergeConfig(rootConfig, defineConfig({
  root,
  appType: 'mpa',
  cacheDir: `${root}/node_modules/.vite`,
  define: {
    __VAPOR__: false,
    __VAPOR_PACKAGES__: JSON.stringify([...listVaporPackages(), ...listPlainPackages()]),
  },
  plugins: [ignoreDocsBlocks(), vaporStage()],
}))
