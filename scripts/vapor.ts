import type { Plugin } from 'vite'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, relative, resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'

const root = resolve(import.meta.dirname, '..')
const packagesDir = resolve(root, 'packages')

/** Vue 3.6 single-file build with the Vapor runtime, so tests and dev share one instance. */
export const vaporVueEntry = resolve(root, 'node_modules/vue-vapor/dist/vue.runtime-with-vapor.esm-browser.js')

/** `x.vapor.ts` takes the place of `x.ts` in Vapor, for what one source cannot do in both. */
function findVaporVariant(file: string) {
  const variant = file.replace(/\.ts$/, '.vapor.ts')
  return variant !== file && !file.endsWith('.vapor.ts') && existsSync(variant) ? variant : undefined
}

function vaporVariants(): Plugin {
  return {
    name: 'v-c:vapor-variants',
    enforce: 'pre',
    async resolveId(id, importer, options) {
      if (!/^(?:[./]|@v-c\/)/.test(id))
        return
      const resolved = await this.resolve(id, importer, { ...options, skipSelf: true })
      return resolved && !resolved.external ? findVaporVariant(resolved.id) : undefined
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

/** The Virtual DOM components that live in the otherwise renderless `@v-c/util`. */
const vdomOnlyUtil = /\b(?:RenderComponent|PortalWrapper|Portal)\b/

/** A package opts in to Vapor by declaring `./vapor` in its `exports`. */
export function hasVaporEntry(name: string) {
  const file = resolve(packagesDir, name, 'package.json')
  return existsSync(file) && !!JSON.parse(readFileSync(file, 'utf-8')).exports?.['./vapor']
}

export function listVaporPackages() {
  return readdirSync(packagesDir).filter(hasVaporEntry)
}

function resolveSource(base: string) {
  return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]
    .find(file => existsSync(file) && statSync(file).isFile())
}

const relativeImportRE = /\b(?:import|export)\s(?!type\b)[^'"]*?from\s*['"](\.[^'"]+)['"]|\bimport\s*['"](\.[^'"]+)['"]/g

/** Whether a source file is, or leads to, a component, and so differs per output. */
export function reachesComponent(file: string, seen = new Set<string>()): boolean {
  if (/\.(?:vue|tsx)$/.test(file))
    return true
  if (seen.has(file))
    return false
  seen.add(file)
  return [...readFileSync(file, 'utf-8').matchAll(relativeImportRE)].some((match) => {
    const target = resolveSource(resolve(dirname(file), match[1] ?? match[2]))
    return !!target && reachesComponent(target, seen)
  })
}

/** Marks a file of the Virtual DOM output in the import of a Vapor chunk. */
const sharedPrefix = 'v-c-dist:'

/**
 * Import rules of a Vapor build:
 *
 * - `.ts` files without components are not emitted again but imported from the
 *   Virtual DOM output. Injection keys and module state must exist once, or the
 *   two outputs cannot see each other's context.
 * - `@v-c/x` becomes `@v-c/x/vapor`. A dependency without that entry fails the
 *   build: a Virtual DOM component renders nothing in a plain Vapor app.
 * - `@v-c/util/dist/x` becomes `@v-c/util/dist/vapor/x` if there is an `x.vapor.ts`.
 *
 * `external` is matched before plugins, so it must not cover `@v-c/*`.
 */
export function vaporImports({ inputDir, outDir }: { inputDir: string, outDir: string }): Plugin {
  const vaporDir = resolve(outDir, 'vapor')
  return {
    name: 'v-c:vapor-imports',
    enforce: 'pre',
    resolveId(id, importer) {
      if (!importer)
        return

      if (id.startsWith('.')) {
        const file = resolveSource(resolve(dirname(importer.split('?')[0]), id))
        if (!file || !file.startsWith(`${inputDir}/`) || reachesComponent(file))
          return
        // `renderChunk` makes it relative to the chunk. Rolldown's own `external: 'relative'`
        // is off by one level for each directory the importer is in.
        return { id: sharedPrefix + relative(inputDir, file).replace(/\.ts$/, '.js'), external: true }
      }

      const [, name, subpath] = id.match(/^@v-c\/([^/]+)(\/.+)?$/) ?? []
      if (!name)
        return
      if (renderless.has(name) || subpath === '/vapor') {
        const file = subpath && resolveSource(resolve(packagesDir, name, 'src', subpath.replace(/^\/dist\//, '').replace(/\.js$/, '')))
        return { id: file && findVaporVariant(file) ? id.replace('/dist/', '/dist/vapor/') : id, external: true }
      }
      if (!hasVaporEntry(name))
        this.error(`${importer} imports "${id}", which has no "./vapor" entry yet.`)
      if (!subpath)
        return { id: `${id}/vapor`, external: true }
      const file = resolveSource(resolve(packagesDir, name, 'src', subpath.replace(/^\/dist\//, '').replace(/\.js$/, '')))
      if (!file || reachesComponent(file))
        this.error(`${importer} deep-imports a component from "${id}". Import it from "@v-c/${name}/vapor".`)
      return { id, external: true }
    },
    transform(code, id) {
      if (!id.startsWith(`${inputDir}/`))
        return
      for (const [statement] of code.matchAll(/\bimport\s(?!type\b)[^'"]*?from\s*['"]@v-c\/util[^'"]*['"]/g)) {
        if (vdomOnlyUtil.test(statement))
          this.error(`Virtual DOM component used in a Vapor build: ${statement}`)
      }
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
        for (const id of chunk.imports) {
          if (id.startsWith(sharedPrefix) && !existsSync(resolve(outDir, id.slice(sharedPrefix.length))))
            this.error(`${chunk.fileName} imports "${id.slice(sharedPrefix.length)}", which the Virtual DOM build did not emit.`)
        }
        if (/\bimport\s*\{[^}]*\b(?:defineComponent|createVNode|createElementBlock|h)\b[^}]*\}\s*from\s*"vue"/.test(chunk.code))
          this.error(`${chunk.fileName} contains Virtual DOM output.`)
      }
    },
  }
}
