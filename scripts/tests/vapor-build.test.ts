import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { build } from 'vite'
import { afterEach, describe, expect, it } from 'vitest'
import { definePackageConfig } from '../vite.package'

const roots: string[] = []
afterEach(() => roots.splice(0).forEach(root => rmSync(root, { recursive: true })))

/** Runs the Vapor build of a package made of `files`. Its Virtual DOM build is only pretended. */
async function buildVapor(files: Record<string, string>, shared: string[] = []) {
  const root = realpathSync(mkdtempSync(resolve(tmpdir(), 'v-c-build-')))
  roots.push(root)
  const write = (file: string, content: string) => {
    mkdirSync(dirname(resolve(root, file)), { recursive: true })
    writeFileSync(resolve(root, file), content)
  }
  write('package.json', '{ "type": "module" }')
  write('src/V.vue', '<template><i /></template>')
  Object.entries(files).forEach(([file, content]) => write(`src/${file}`, content))
  shared.forEach(file => write(`dist/${file}`, ''))
  await build({ ...definePackageConfig({ packageRoot: root, vapor: true }), root, configFile: false, logLevel: 'silent' })
  return (file: string) => readFileSync(resolve(root, 'dist/vapor', file), 'utf-8')
}

const exportV = `export { default as V } from './V.vue'\n`

describe('vapor build', () => {
  it('imports files that are the same in both outputs from the Virtual DOM one', async () => {
    const read = await buildVapor({
      'index.ts': `${exportV}export { key } from './hooks/key'`,
      'hooks/key.ts': `export const key = Symbol('key')`,
    }, ['hooks/key.js'])
    expect(read('index.js')).toContain('"../hooks/key.js"')
  })

  it('uses x.vapor.ts of the package itself, also behind another file', async () => {
    const read = await buildVapor({
      'index.ts': `${exportV}export { name } from './middle'`,
      'middle.ts': `import { mode } from './mode'\nexport const name = mode + '!'`,
      'mode.ts': `export const mode = 'vdom'`,
      'mode.vapor.ts': `export const mode = 'vapor'`,
    })
    expect(read('middle.js')).toContain('./mode.js')
    expect(read('mode.js')).toContain('"vapor"')
  })

  it('lets a variant handle vnodes', async () => {
    const read = await buildVapor({
      'index.ts': `${exportV}export { mode } from './mode'`,
      'mode.ts': `export const mode = 'vdom'`,
      'mode.vapor.ts': `import { isVNode, h } from 'vue'\nexport const mode = (node: any) => isVNode(node) && h('i')`,
    })
    expect(read('mode.js')).toContain('isVNode')
  })

  it('emits a file again if it imports another component package', async () => {
    const read = await buildVapor({
      'index.ts': `${exportV}export { use } from './use'`,
      'use.ts': `import Portal from '@v-c/portal'\nexport const use = () => Portal`,
    })
    expect(read('use.js')).toContain('"@v-c/portal/vapor"')
  })

  it('does not count imports that are only types', async () => {
    const read = await buildVapor({
      'index.ts': `${exportV}export { key } from './key'`,
      'key.ts': `import { type PortalProps } from '@v-c/portal'\nexport const key = Symbol('key') as unknown as PortalProps`,
    }, ['key.js'])
    expect(read('index.js')).toContain('"../key.js"')
  })

  it.each([
    ['an example in a comment', `/** import Portal from '@v-c/portal' */\n// import { h } from 'vue'\nexport const key = Symbol('key')`],
    ['an export before a type', `export const key = Symbol('key')\nexport type { X } from './V.vue'`],
    ['an import that is only used as a type', `import { PortalProps } from '@v-c/portal'\nexport const key = Symbol('key') as unknown as PortalProps`],
    ['a string', `export const key = Symbol('key')\nexport const text = "import { h } from 'vue'"`],
  ])('is not misled by %s', async (_name, code) => {
    const read = await buildVapor({ 'index.ts': `${exportV}export { key } from './key.js'`, 'key.ts': code }, ['key.js'])
    expect(read('index.js')).toContain('"../key.js"')
  })

  it('allows symbols that belong to an instance or a call', async () => {
    const read = await buildVapor({
      'index.ts': `export { default } from './A.vue'\nexport { create } from './create'`,
      'A.vue': `<script setup lang="ts">\nimport { ref } from 'vue'\nconst a = ref(Symbol('a').description)\n</script>\n<template><i>{{ a }}</i></template>`,
      'create.ts': `import Portal from '@v-c/portal'\nexport const create = () => [Symbol('key'), Portal]`,
    })
    expect(read('create.js')).toContain('Symbol')
  })

  it('takes a variant of a .tsx file', async () => {
    const read = await buildVapor({
      'index.ts': `${exportV}export { mode } from './mode'`,
      'mode.tsx': `export const mode = <i />`,
      'mode.vapor.ts': `export const mode = 'vapor'`,
    })
    expect(read('mode.js')).toContain('"vapor"')
  })

  it('allows deep imports without components from packages that have no Vapor output', async () => {
    const read = await buildVapor({
      'index.ts': `${exportV}export { conductCheck } from '@v-c/tree/dist/utils/conductUtil.js'`,
    })
    expect(read('index.js')).toContain('"@v-c/tree/dist/utils/conductUtil.js"')
  })

  it('takes the variants of util', async () => {
    const read = await buildVapor({
      'index.ts': `${exportV}export { default as SlotRoot } from '@v-c/util/dist/SlotRoot'`,
    })
    expect(read('index.js')).toContain('"@v-c/util/dist/vapor/SlotRoot"')
  })

  it.each([
    ['a shared file with a Virtual DOM component', {
      'index.ts': `${exportV}export { P } from './context'`,
      'context.ts': `import { defineComponent } from 'vue'\nexport const P = defineComponent({})`,
    }, 'context.ts uses "defineComponent"'],
    ['the same behind another shared file', {
      'index.ts': `${exportV}export { a } from './a'`,
      'a.ts': `export * from './b'`,
      'b.ts': `import { h as create } from 'vue'\nexport const a = () => create('i')`,
    }, 'b.ts uses "h"'],
    ['vnode helpers of util', {
      'index.ts': `${exportV}export { a } from './a'`,
      'a.ts': `import { filterEmpty } from '@v-c/util/dist/props-util'\nexport const a = filterEmpty`,
    }, 'uses "filterEmpty"'],
    ['vnode helpers in a component', {
      'index.ts': `export { default } from './A.vue'`,
      'A.vue': `<script setup lang="ts">\nimport { h } from 'vue'\nconst A = () => h('i')\n</script>\n<template><A /></template>`,
    }, 'uses "h"'],
    ['the default export of a vnode helper', {
      'index.ts': `${exportV}export { a } from './a'`,
      'a.ts': `import Render from '@v-c/util/dist/RenderComponent'\nexport const a = Render`,
    }, 'uses "RenderComponent"'],
    ['all of Vue at once', {
      'index.ts': `${exportV}export { a } from './a'`,
      'a.ts': `import * as Vue from 'vue'\nexport const a = () => Vue.h('i')`,
    }, 'uses "*"'],
    ['an import with a quote in a comment', {
      'index.ts': `${exportV}export { a } from './a'`,
      'a.ts': `import {\n  computed, // don't drop\n  h,\n} from 'vue'\nexport const a = computed(() => h('i'))`,
    }, 'uses "h"'],
    ['vnode helpers behind a deep import', {
      'index.ts': `${exportV}export { a } from './a'`,
      'a.ts': `import { convertDataToEntities } from '@v-c/tree/dist/utils/treeUtil.js'\nexport const a = convertDataToEntities`,
    }, 'treeUtil.ts uses "toArray"'],
    ['a deep import that Node cannot find', {
      'index.ts': `${exportV}export { conductCheck } from '@v-c/tree/dist/utils/conductUtil'`,
    }, 'needs the extension ".js"'],
    ['the same in a shared file', {
      'index.ts': `${exportV}export { a } from './a'`,
      'a.ts': `import { conductCheck } from '@v-c/tree/dist/utils/conductUtil'\nexport const a = conductCheck`,
    }, 'needs the extension ".js"'],
    ['an extension that exports adds', {
      'index.ts': `${exportV}export { default as SlotRoot } from '@v-c/util/dist/SlotRoot.js'`,
    }, 'must not have the extension'],
    ['a missing extension of a package without components', {
      'index.ts': `${exportV}export { default as D } from '@v-c/mini-decimal/dist/MiniDecimal'`,
    }, 'needs the extension ".js"'],
    ['a path that is not exported', {
      'index.ts': `${exportV}export { default as SlotRoot } from '@v-c/util/SlotRoot'`,
    }, 'not in the "exports"'],
    ['a helper that needs the scope id of a vnode', {
      'index.ts': `export { default } from './A.vue'`,
      'A.vue': `<script setup lang="ts">\nimport { useScopeIdAttrs } from '@v-c/util'\nconst a = useScopeIdAttrs()\n</script>\n<template><i v-bind="a" /></template>`,
    }, 'uses "useScopeIdAttrs"'],
    ['a symbol in the script of a component', {
      'index.ts': `export { default, key } from './A.vue'`,
      'A.vue': `<script lang="ts">\nexport const key = Symbol('key')\n</script>\n<script setup lang="ts">\nconst a = 1\n</script>\n<template><i>{{ a }}</i></template>`,
    }, 'Move the symbol'],
    ['a lazy import of a file that is not there', {
      'index.ts': `${exportV}export { load } from './lazy'`,
      'lazy.ts': `export const load = () => [import('./c'), import('./V.vue')]`,
      'c.ts': `export const c = 1`,
    }, 'did not emit'],
    ['a symbol next to a lazy component', {
      'index.ts': `${exportV}export { load } from './lazy'`,
      'lazy.ts': `export const key = Symbol('key')\nexport const load = () => import('./V.vue')`,
    }, 'Move the symbol'],
    ['a symbol that would exist twice', {
      'index.ts': `${exportV}export { key } from './context'`,
      'context.ts': `import Portal from '@v-c/portal'\nexport const key = Symbol('key')\nexport const P = Portal`,
    }, 'Move the symbol'],
    ['a package without a Vapor output', {
      'index.ts': `${exportV}export { default as X } from '@v-c/unknown'`,
    }, 'no "./vapor" entry yet'],
    ['a deep import of a component', {
      'index.ts': `${exportV}export { default as P } from '@v-c/portal/dist/Portal'`,
    }, 'deep-imports a component'],
  ])('rejects %s', async (_name, files, message) => {
    await expect(buildVapor(files as any)).rejects.toThrow(message)
  })
})
