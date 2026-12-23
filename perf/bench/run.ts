/**
 * Mount and update times of a package in Chrome, for both rendering modes.
 *
 *   pnpm bench checkbox                  # Virtual DOM, Vapor, and the floor of both
 *   pnpm bench checkbox --against next   # plus the package as of a git ref
 *
 * `cases/<name>.vue` renders the component once per row. The optional
 * `cases/<name>.floor.vue` renders the least markup that does the same: no
 * version of the component can be faster than that. A case may also have the name
 * of a helper instead of a package, like `slot-target`.
 *
 * Every version is a production build, left unminified so that its page, kept in
 * `node_modules/.cache/bench`, can be profiled: open it and run `bench.run()`.
 */
import type { Plugin } from 'vite'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { chromium } from 'playwright-core'
import { build } from 'vite'
import tsxResolveTypes from 'vite-plugin-tsx-resolve-types'
import { hasVaporEntry, vaporVue } from '../../scripts/vapor.ts'

const root = resolve(import.meta.dirname, '../..')
const cacheDir = resolve(root, 'node_modules/.cache/bench')
const metrics = ['first', 'mount', 'all', 'one'] as const

type Result = Record<typeof metrics[number], number>

interface Version {
  label: string
  vapor: boolean
  caseFile: string
  /** Directory holding the `packages` to build from. */
  source: string
}

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

function findModule(base: string) {
  return ['', '.ts', '.tsx', '.vue', '/index.ts', '/index.tsx']
    .map(suffix => base + suffix)
    .find(file => existsSync(file) && statSync(file).isFile())
}

/** Unpacks the packages of a git ref. The working tree is left alone. */
function checkoutPackages(ref: string) {
  let commit: string
  try {
    commit = execFileSync('git', ['rev-parse', '--verify', '--short', '--end-of-options', `${ref}^{commit}`], { cwd: root, encoding: 'utf-8', stdio: 'pipe' }).trim()
  }
  catch {
    fail(`Unknown git ref: ${ref}`)
  }
  const dir = resolve(cacheDir, 'refs', commit)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const archive = execFileSync('git', ['archive', commit, 'packages'], { cwd: root, maxBuffer: 2 ** 30 })
  execFileSync('tar', ['-x', '-C', dir], { input: archive })
  // Runtime props are derived from types, also from those of other packages. These
  // are normally found through the `node_modules` of a package, which an unpacked
  // ref does not have. A type that is not found drops the props without an error.
  const names = readdirSync(resolve(dir, 'packages'))
  names.forEach(name => rmSync(resolve(dir, 'packages', name, 'tsconfig.json'), { force: true }))
  const paths = Object.fromEntries(names.flatMap(name => [
    [`@v-c/${name}`, [`./packages/${name}/src`]],
    [`@v-c/${name}/dist/*`, [`./packages/${name}/src/*`]],
  ]))
  writeFileSync(resolve(dir, 'tsconfig.json'), JSON.stringify({
    compilerOptions: { target: 'ES2020', module: 'ESNext', moduleResolution: 'bundler', jsx: 'preserve', baseUrl: '.', paths },
  }))
  return { commit, dir }
}

function resolveSources({ caseFile, source, vapor }: Version): Plugin {
  const vueEntry = realpathSync(resolve(root, 'node_modules', vapor ? 'vue-vapor' : 'vue', 'dist/vue.runtime.esm-bundler.js'))
  return {
    name: 'v-c:bench-sources',
    enforce: 'pre',
    async resolveId(id, importer, options) {
      if (id === 'vue')
        return vueEntry
      if (id === 'bench:case')
        return caseFile
      const [, name, subpath = ''] = id.match(/^@v-c\/([^/]+)(\/.+)?$/) ?? []
      if (name) {
        const file = findModule(`${source}/packages/${name}/src${subpath.replace(/^\/dist\b/, '').replace(/\.js$/, '')}`)
        return file ?? this.error(`Cannot find "${id}" in ${source}`)
      }
      // An unpacked ref has no node_modules: use the ones of the working tree.
      if (source !== root && importer?.startsWith(`${source}/`) && !/^[./\0]/.test(id))
        return this.resolve(id, importer.replace(source, root), { ...options, skipSelf: true })
    },
  }
}

async function buildPage(version: Version, count: number) {
  const entry = '\0bench:entry'
  const result = await build({
    configFile: false,
    root: import.meta.dirname,
    logLevel: 'error',
    define: {
      'process.env.NODE_ENV': '"production"',
      '__VUE_OPTIONS_API__': 'true',
      '__VUE_PROD_DEVTOOLS__': 'false',
      '__VUE_PROD_HYDRATION_MISMATCH_DETAILS__': 'false',
    },
    plugins: [
      {
        name: 'v-c:bench-entry',
        resolveId: id => id === 'bench:entry' ? entry : undefined,
        load: id => id === entry
          ? `import { ${version.vapor ? 'createVaporApp' : 'createApp'} as create } from 'vue'
             import Host from ${JSON.stringify(resolve(import.meta.dirname, 'Host.vue'))}
             create(Host, { count: ${count} }).mount('#app')`
          : undefined,
      },
      version.vapor ? vaporVue() : vue(),
      resolveSources(version),
      vueJsx(),
      tsxResolveTypes({ defaultPropsToUndefined: ['Boolean'] }),
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: { input: 'bench:entry', output: { format: 'iife' } },
    },
  })
  const { output } = Array.isArray(result) ? result[0] : result as Extract<typeof result, { output: unknown }>
  const code = output.map(file => file.type === 'chunk' ? file.code : '').join('\n')
  const file = resolve(cacheDir, `${version.label.replace(/\W+/g, '-')}.html`)
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><div id="app"></div><script>${code.replaceAll('</script', '<\\/script')}</script>`)
  return pathToFileURL(file).href
}

function median(values: number[]) {
  return values.sort((a, b) => a - b)[values.length >> 1]
}

async function main() {
  const { values: options, positionals: [name] } = parseArgs({
    allowPositionals: true,
    options: {
      against: { type: 'string' },
      count: { type: 'string', default: '1000' },
      rounds: { type: 'string', default: '5' },
    },
  })
  const count = Number(options.count)
  const rounds = Number(options.rounds)
  if (!name || !(count > 0) || !(rounds > 0))
    fail('Usage: pnpm bench <package> [--against <git ref>] [--count 1000] [--rounds 5]')

  const caseFile = resolve(import.meta.dirname, 'cases', `${name}.vue`)
  const floorFile = resolve(import.meta.dirname, 'cases', `${name}.floor.vue`)
  if (!existsSync(caseFile))
    fail(`Add perf/bench/cases/${name}.vue first, see cases/checkbox.vue.`)

  mkdirSync(cacheDir, { recursive: true })
  const versions: Version[] = []
  if (options.against) {
    const { commit, dir } = checkoutPackages(options.against)
    versions.push({ label: `${name} vdom @${commit}`, vapor: false, caseFile, source: dir })
  }
  // A case that is not named after a package measures helpers, which have both modes
  const modes = hasVaporEntry(name) || !existsSync(resolve(root, 'packages', name)) ? [false, true] : [false]
  for (const [file, suffix] of [[caseFile, ''], [floorFile, ' (floor)']]) {
    if (existsSync(file))
      versions.push(...modes.map(vapor => ({ label: `${name} ${vapor ? 'vapor' : 'vdom'}${suffix}`, vapor, caseFile: file, source: root })))
  }

  // One at a time: `@vitejs/plugin-vue` caches parsed files per process, so parallel
  // builds would mix up the two compilers.
  const pages: (Version & { url: string })[] = []
  for (const version of versions)
    pages.push({ ...version, url: await buildPage(version, count) })

  const results = new Map<string, Result[]>(versions.map(({ label }) => [label, []]))
  const elements = new Map<string, number>()

  const browser = await chromium.launch({ channel: 'chrome' })
    .catch((error: Error) => fail(`Google Chrome is needed to run the benchmark.\n${error.message}`))
  try {
    for (let round = 0; round < rounds; round++) {
      // Take turns, in alternating order, so that a busy machine hits all alike.
      for (const { label, url } of round % 2 ? pages.toReversed() : pages) {
        const page = await browser.newPage()
        const errors: Error[] = []
        page.on('pageerror', error => errors.push(error))
        await page.goto(url)
        const result = await page.evaluate(() => (globalThis as any).bench.run() as Promise<Result>)
          .catch((error: Error) => {
            throw new Error(`${label}: ${errors[0]?.message ?? error.message}`)
          })
        if (errors.length)
          throw new Error(`${label}: ${errors[0].message}`)
        results.get(label)!.push(result)
        elements.set(label, await page.evaluate(() => document.querySelectorAll('body *').length))
        await page.close()
      }
    }
  }
  finally {
    await browser.close()
  }

  console.log(`\n${count} rows, median of ${rounds} rounds, in ms. first: cold mount, mount: warm mount,`)
  console.log('all: 20 updates of every row, one: 20 updates of a single row.\n')
  console.log(`| version | ${metrics.join(' | ')} |\n| --- |${' ---: |'.repeat(metrics.length)}`)
  for (const [label, runs] of results)
    console.log(`| ${label} | ${metrics.map(metric => median(runs.map(run => run[metric])).toFixed(1)).join(' | ')} |`)
  // Times only compare if every version renders the same
  const rendered = [...elements].filter(([label]) => !label.endsWith('(floor)'))
  if (new Set(rendered.map(([, amount]) => amount)).size > 1)
    console.warn(`\nThe versions do not render the same number of elements: ${rendered.map(([label, amount]) => `${label} ${amount}`).join(', ')}`)
  console.log(`\nPages to profile: ${cacheDir}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
