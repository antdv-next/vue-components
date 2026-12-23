import type { Plugin } from 'vite'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, relative, resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { analyzeCode, analyzeFile, hasSource, resolveRelative, resolveSource } from './analyze.ts'

const root = resolve(import.meta.dirname, '..')
const packagesDir = resolve(root, 'packages')

/** Vue 3.6 single-file build with the Vapor runtime, so tests and dev share one instance. */
export const vaporVueEntry = resolve(root, 'node_modules/vue-vapor/dist/vue.runtime-with-vapor.esm-browser.js')

function isVariant(file: string) {
  return file.endsWith('.vapor.ts')
}

/** `x.vapor.ts` takes the place of `x.ts` or `x.tsx` in Vapor, for what one source cannot do in both. */
function findVaporVariant(file: string) {
  const variant = file.replace(/\.tsx?$/, '.vapor.ts')
  return variant !== file && !isVariant(file) && existsSync(variant) ? variant : undefined
}

function vaporVariants(): Plugin {
  return {
    name: 'v-c:vapor-variants',
    enforce: 'pre',
    async resolveId(id, importer, options) {
      if (!/^(?:[./]|@v-c\/)/.test(id))
        return
      const resolved = await this.resolve(id, importer, { ...options, skipSelf: true })
      const variant = resolved && !resolved.external ? findVaporVariant(resolved.id) : undefined
      // A variant may build on the file it replaces
      return variant !== importer ? variant : undefined
    },
  }
}

/** `@vitejs/plugin-vue` compiling for Vapor. It would pick the 3.5 compiler by itself. */
export function vaporVue() {
  const compiler = createRequire(import.meta.url)('vue-vapor/compiler-sfc')
  return [vaporVariants(), vue({ compiler, features: { vapor: true } })]
}

/** Packages without components: both outputs import the very same files. */
const renderless = new Set(['async-validator', 'fast-color', 'mini-decimal', 'util'])

/**
 * What only works with vnodes. It fails silently in Vapor, so the build rejects it.
 * An `x.vapor.ts` may use it: it is written for Vapor, and may have to handle vnodes
 * from the interop plugin.
 */
const vdomOnly = {
  vue: [
    '*',
    'cloneVNode',
    'Comment',
    'createApp',
    'createBlock',
    'createCommentVNode',
    'createElementBlock',
    'createElementVNode',
    'createStaticVNode',
    'createTextVNode',
    'createVNode',
    'defineAsyncComponent',
    'defineComponent',
    'Fragment',
    'h',
    'openBlock',
    'render',
    'renderList',
    'renderSlot',
    'resolveDynamicComponent',
    'Static',
    'Text',
    'withCtx',
  ],
  util: [
    '*',
    'cloneElement',
    'cloneFreshVNode',
    'cloneVNodes',
    'customRenderSlot',
    'deepCloneElement',
    'filterEmpty',
    'flattenChildren',
    'getNodeChildren',
    'getNodeProps',
    'Portal',
    'PortalWrapper',
    'RenderComponent',
    'toArray',
    'triggerVNodeUpdate',
    'useScopeIdAttrs',
  ],
}

/** A package opts in to Vapor by declaring `./vapor` in its `exports`. */
export function hasVaporEntry(name: string) {
  const file = resolve(packagesDir, name, 'package.json')
  return existsSync(file) && !!JSON.parse(readFileSync(file, 'utf-8')).exports?.['./vapor']
}

export function listVaporPackages() {
  return readdirSync(packagesDir).filter(hasVaporEntry)
}

/** Splits `@v-c/x/dist/y` and finds its source, or the one of the package root. */
function parsePackageImport(id: string) {
  const [, name, subpath] = id.match(/^@v-c\/([^/]+)(\/.+)?$/) ?? []
  if (!name)
    return
  const path = subpath?.replace(/^\/dist(?=\/)/, '').replace(/\.js$/, '') ?? ''
  return { name, subpath, file: resolveSource(resolve(packagesDir, name, `src${path}`)) }
}

/**
 * Why Node cannot find a deep import by the `exports` of its package, if so.
 * Bundlers are as strict where the `exports` add an extension, and guess it otherwise.
 */
function checkDeepImport(name: string, subpath: string) {
  const { exports } = JSON.parse(readFileSync(resolve(packagesDir, name, 'package.json'), 'utf-8'))
  const path = `.${subpath}`
  const [match] = Object.keys(exports)
    .map(key => ({ key, parts: key.split('*') }))
    .filter(({ key, parts: [start, end] }) => end === undefined
      ? path === key
      : path.length >= key.length && path.startsWith(start) && path.endsWith(end))
    // Like Node: an exact key, then the longest text before the `*`
    .sort((a, b) => a.parts.length - b.parts.length || b.parts[0].length - a.parts[0].length || b.key.length - a.key.length)
  if (!match)
    return `is not in the "exports" of "@v-c/${name}"`
  const [start, end = ''] = match.parts
  let target = exports[match.key]
  target = Array.isArray(target) ? target[0] : target
  target = target?.import ?? target?.default ?? target
  const file = String(target).replaceAll('*', path.slice(start.length, path.length - end.length))
  if (!file.endsWith('.js'))
    return 'needs the extension ".js"'
  if (file.endsWith('.js.js'))
    return 'must not have the extension ".js", which "exports" adds'
  const [, variant, stem] = file.match(/^\.\/dist\/(vapor\/)?(.+)\.js$/) ?? []
  const source = stem && resolve(packagesDir, name, 'src', stem)
  if (!source || !hasSource(variant ? `${source}.vapor` : source))
    return `leads to "${file}", which has no source`
}

function reaches(file: string, test: (file: string) => boolean, seen = new Set<string>()): boolean {
  if (test(file))
    return true
  if (seen.has(file))
    return false
  seen.add(file)
  return analyzeFile(file).imports.some(({ id }) => {
    const target = resolveRelative(file, id)
    return !!target && reaches(target, test, seen)
  })
}

const leadsToVariant = (file: string) => reaches(file, item => !!findVaporVariant(item))

/**
 * Whether a source file is not the same in both outputs: it is, or leads to, a
 * component, a file with an `x.vapor.ts`, or a package import that has another
 * target in Vapor.
 */
export function differsPerOutput(file: string): boolean {
  return reaches(file, item => /\.(?:vue|tsx|vapor\.ts)$/.test(item) || !!findVaporVariant(item)
    || analyzeFile(item).imports.some(({ id }) => {
      const target = parsePackageImport(id)
      if (!target)
        return false
      if (renderless.has(target.name))
        return !!target.subpath && !!target.file && leadsToVariant(target.file)
      return !target.subpath || !target.file || differsPerOutput(target.file)
    }))
}

/** Names the Virtual DOM APIs that a module imports, if any. */
function findVdomOnly(file: string, code?: string) {
  const { imports } = code === undefined ? analyzeFile(file) : analyzeCode(file, code)
  return imports.flatMap(({ id, names }) => {
    const util = id.match(/^@v-c\/util(?:\/(?:.*\/)?([^/]+?)(?:\.js)?)?$/)
    const banned = id === 'vue' ? vdomOnly.vue : util ? vdomOnly.util : []
    // A default export goes by the name of its file
    return names.map(name => name === 'default' ? util?.[1] ?? name : name).filter(name => banned.includes(name))
  })
}

/** Marks a file of the Virtual DOM output in the import of a Vapor chunk. */
const sharedPrefix = 'v-c-dist:'

/**
 * Import rules of a Vapor build:
 *
 * - `.ts` files that are the same in both are not emitted again but imported from
 *   the Virtual DOM output. Injection keys and module state must exist once, or
 *   the two outputs cannot see each other's context.
 * - `@v-c/x` becomes `@v-c/x/vapor`. A dependency without that entry fails the
 *   build: a Virtual DOM component renders nothing in a plain Vapor app.
 * - A deep import is only for files without components. It needs no `./vapor`.
 * - `@v-c/util/dist/x` becomes `@v-c/util/dist/vapor/x` if there is an `x.vapor.ts`.
 *
 * `external` is matched before plugins, so it must not cover `@v-c/*`.
 */
export function vaporImports({ inputDir, outDir }: { inputDir: string, outDir: string }): Plugin {
  const vaporDir = resolve(outDir, 'vapor')
  const checked = new Set<string>()

  function failUnfound(target: { name: string, subpath?: string } | undefined, id: string, importer: string, fail: (message: string) => never) {
    const problem = target?.subpath && checkDeepImport(target.name, target.subpath)
    if (problem)
      fail(`${importer} imports "${id}", which ${problem}.`)
  }

  /** Shared files skip `transform`, so their Virtual DOM code has to be found here. */
  function checkShared(file: string, fail: (message: string) => never) {
    if (checked.has(file))
      return
    checked.add(file)
    const [name] = findVdomOnly(file)
    if (name)
      fail(`${file} uses "${name}", which only works in the Virtual DOM, but is shared with Vapor.`)
    for (const { id } of analyzeFile(file).imports) {
      const target = parsePackageImport(id)
      failUnfound(target, id, file, fail)
      const next = target && !renderless.has(target.name) ? target.file : resolveRelative(file, id)
      if (next)
        checkShared(next, fail)
    }
  }

  return {
    name: 'v-c:vapor-imports',
    enforce: 'pre',
    resolveId(id, importer) {
      if (!importer)
        return

      if (id.startsWith('.')) {
        const file = resolveSource(resolve(dirname(importer.split('?')[0]), id))
        if (!file || !file.startsWith(`${inputDir}/`) || differsPerOutput(file))
          return
        checkShared(file, message => this.error(message))
        // `renderChunk` makes it relative to the chunk. Rolldown's own `external: 'relative'`
        // is off by one level for each directory the importer is in.
        return { id: sharedPrefix + relative(inputDir, file).replace(/\.ts$/, '.js'), external: true }
      }

      const target = parsePackageImport(id)
      if (!target)
        return
      const { name, subpath, file } = target
      if (subpath === '/vapor')
        return { id, external: true }
      if (renderless.has(name)) {
        failUnfound(target, id, importer, message => this.error(message))
        if (file && subpath && findVaporVariant(file))
          return { id: id.replace('/dist/', '/dist/vapor/'), external: true }
        if (file && leadsToVariant(file))
          this.error(`${importer} imports "${id}", which leads to a file with a Vapor variant. Import that one directly.`)
        return { id, external: true }
      }
      if (subpath) {
        if (!file || differsPerOutput(file))
          this.error(`${importer} deep-imports a component from "${id}". Import it from "@v-c/${name}".`)
        failUnfound(target, id, importer, message => this.error(message))
        checkShared(file, message => this.error(message))
        return { id, external: true }
      }
      if (!hasVaporEntry(name))
        this.error(`${importer} imports "${id}", which has no "./vapor" entry yet.`)
      return { id: `${id}/vapor`, external: true }
    },
    transform(_code, id) {
      const file = id.split('?')[0]
      if (!file.startsWith(`${inputDir}/`))
        return
      // Compiled templates are left to `generateBundle`
      const [name] = id === file && !isVariant(file) ? findVdomOnly(file) : []
      if (name)
        this.error(`${file} uses "${name}", which only works in the Virtual DOM.`)
      if (/\.(?:ts|vue)$/.test(file) && analyzeFile(file).createsSymbol)
        this.error(`${file} is emitted for each output, and so is its symbol. Move the symbol to a file without components.`)
    },
    renderChunk(code, chunk) {
      const toDist = relative(dirname(resolve(vaporDir, chunk.fileName)), outDir)
      return code.replaceAll(sharedPrefix, `${toDist}/`)
    },
    // Runs after the Virtual DOM build, so every shared file must be there by now.
    generateBundle(_options, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk')
          continue
        for (const id of [...chunk.imports, ...chunk.dynamicImports]) {
          if (id.startsWith(sharedPrefix) && !existsSync(resolve(outDir, id.slice(sharedPrefix.length))))
            this.error(`${chunk.fileName} imports "${id.slice(sharedPrefix.length)}", which the Virtual DOM build did not emit.`)
        }
        if (!chunk.moduleIds.some(isVariant) && findVdomOnly(chunk.fileName, chunk.code).length)
          this.error(`${chunk.fileName} contains Virtual DOM output.`)
      }
    },
  }
}
