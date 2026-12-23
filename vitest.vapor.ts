import type { Plugin } from 'vite'
import { readFileSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vueJsx from '@vitejs/plugin-vue-jsx'
import VueJsxAutoProps from 'vite-plugin-tsx-resolve-types'
import { defineProject } from 'vitest/config'
import { listVaporPackages, vaporVue, vaporVueEntry } from './scripts/vapor.ts'
import { genListAlias } from './vite.config.ts'

const root = fileURLToPath(new URL('.', import.meta.url))
const testUtilsEntry = realpathSync(resolve(root, 'node_modules/@vue/test-utils/dist/vue-test-utils.esm-bundler.mjs'))

/**
 * Vue Test Utils only walks Virtual DOM trees. Teach the two functions that do so
 * about Vapor instances, and fail loudly once an upgrade changes them.
 */
function patchTestUtils(): Plugin {
  const patches: [string, string][] = [
    ['return (vm &&\n        vm.$.devtoolsRawSetupState)', 'return (vm && vm.$ &&\n        vm.$.devtoolsRawSetupState)'],
    ['function getRootNodes(vnode) {', `function getRootNodes(vnode) {
    if (vnode.component && !vnode.component.subTree) {
        const nodes = [vnode.el];
        // Several roots sit between two text anchors
        while (nodes[0].nodeType === 3 && nodes.at(-1) !== vnode.anchor && nodes.at(-1).nextSibling)
            nodes.push(nodes.at(-1).nextSibling);
        return nodes;
    }`],
  ]
  return {
    name: 'v-c:patch-test-utils',
    enforce: 'pre',
    load(id) {
      if (id.split('?')[0] !== testUtilsEntry)
        return
      return patches.reduce((code, [from, to]) => {
        if (!code.includes(from))
          this.error(`@vue/test-utils changed, update the Vapor patch for: ${from}`)
        return code.replace(from, to)
      }, readFileSync(testUtilsEntry, 'utf-8'))
    },
  }
}

/**
 * Runs the tests of every package with a `./vapor` entry a second time, with its
 * SFCs compiled for Vapor and on Vue 3.6. The tests themselves stay Virtual DOM.
 * `@v-c/util` has no such entry; what it offers in both modes is tested in `tests/dual`.
 * `tests/vapor` holds the few that need a plain Vapor app; only this project runs them.
 */
export function defineVaporProjects() {
  return ['util', ...listVaporPackages()].map(name => defineProject({
    root: resolve(root, 'packages', name),
    plugins: [
      patchTestUtils(),
      vaporVue(),
      VueJsxAutoProps({
        defaultPropsToUndefined: ['Boolean'],
      }),
      vueJsx(),
    ],
    resolve: {
      alias: [
        { find: /^vue(?:-vapor)?$/, replacement: vaporVueEntry },
        { find: /^@vue\/test-utils$/, replacement: resolve(root, 'scripts/vapor-test-utils.ts') },
        { find: /^#test-utils$/, replacement: testUtilsEntry },
        ...genListAlias(),
      ],
    },
    test: {
      name: `vapor/${name}`,
      // The others test what only exists in the Virtual DOM
      ...name === 'util' && { include: ['tests/{dual,vapor}/**/*.test.ts'] },
      environment: 'jsdom',
      setupFiles: [resolve(root, 'scripts/setup-jsdom.ts')],
      server: { deps: { inline: [/@vue\/test-utils/] } },
    },
  }))
}
