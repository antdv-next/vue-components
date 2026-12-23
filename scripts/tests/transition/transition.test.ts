import type { Browser, Page } from 'playwright-core'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { chromium } from 'playwright-core'
import { build } from 'vite'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { genListAlias } from '../../../vite.config'
import { vaporVue } from '../../vapor'

// jsdom runs no transitions, so what the motion classes do needs a real browser.
const root = resolve(import.meta.dirname, '../../..')
const dir = mkdtempSync(resolve(tmpdir(), 'v-c-transition-'))
let browser: Browser

async function buildPage(vapor: boolean) {
  // Decides how the SFC is compiled, which has to match the production runtime below
  vi.stubEnv('NODE_ENV', 'production')
  const result = await build({
    configFile: false,
    root,
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"', '__VUE_OPTIONS_API__': 'true', '__VUE_PROD_DEVTOOLS__': 'false', '__VUE_PROD_HYDRATION_MISMATCH_DETAILS__': 'false' },
    plugins: [
      {
        name: 'entry',
        resolveId: id => id === 'app:entry' ? '\0app:entry' : undefined,
        load: id => id === '\0app:entry'
          ? `import { ${vapor ? 'createVaporApp' : 'createApp'} as create } from 'vue'
             import App from ${JSON.stringify(resolve(import.meta.dirname, 'App.vue'))}
             create(App).mount('#app')`
          : undefined,
      },
      vapor ? vaporVue() : vue(),
    ],
    resolve: {
      alias: [
        { find: /^vue$/, replacement: resolve(root, 'node_modules', vapor ? 'vue-vapor' : 'vue', 'dist/vue.runtime.esm-bundler.js') },
        ...genListAlias(),
      ],
    },
    build: { write: false, rollupOptions: { input: 'app:entry', output: { format: 'iife' } } },
  }) as any
  const { output } = Array.isArray(result) ? result[0] : result
  const css = output.filter((file: any) => file.fileName.endsWith('.css')).map((file: any) => file.source).join('')
  const js = output.filter((file: any) => file.type === 'chunk').map((file: any) => file.code).join('\n')
  const file = resolve(dir, `${vapor}.html`)
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style><div id="app"></div><script>${js.replaceAll('</script', '<\\/script')}</script>`)
  return pathToFileURL(file).href
}

beforeAll(async () => {
  browser = await chromium.launch({ channel: 'chrome' })
}, 30_000)
afterAll(async () => {
  rmSync(dir, { recursive: true, force: true })
  vi.unstubAllEnvs()
  // Takes long on a busy machine
  await browser?.close()
}, 60_000)

/** Changes the state, then samples an element after a frame, half way, and at the end. */
function change(page: Page, key: string, value: unknown, selector: string) {
  return page.evaluate(async ([key, value, selector]) => {
    const { app } = globalThis as any
    const el = document.querySelector(selector as string) as HTMLElement | null
    const wait = (ms: number) => new Promise(done => setTimeout(done, ms))
    app.log.length = 0
    app[key as string].value = value
    await wait(60)
    const target = document.querySelector(selector as string) as HTMLElement
    const opacity = Number(getComputedStyle(target).opacity)
    const middle = { same: !el || el === target, moving: opacity > 0 && opacity < 1, classes: [...new Set(target.className.split(' '))].sort().join(' ') }
    await wait(300)
    const last = document.querySelector(selector as string) as HTMLElement | null
    return { middle, end: last && { classes: last.className, display: getComputedStyle(last).display }, log: [...app.log] }
  }, [key, value, selector] as const)
}

describe.each([['Virtual DOM', false], ['Vapor', true]])('transitions in %s', (_, vapor) => {
  let page: Page
  beforeAll(async () => {
    page = await browser.newPage()
    await page.goto(await buildPage(vapor))
    await page.waitForTimeout(300)
  }, 30_000)

  it('runs on the first render', async () => {
    const log = await page.evaluate(() => (globalThis as any).app.log)
    expect([...log].sort()).toEqual([
      ...['box', 'item', 'item', 'item', 'kept'].map(name => `${name} after-enter`),
      ...['box', 'item', 'item', 'item', 'kept'].map(name => `${name} before-enter`),
    ].sort())
  })

  it.each([['v-if', 'mounted', '#box', 'box'], ['v-show', 'visible', '#kept', 'kept']])('leaves and enters with %s', async (_, key, selector, name) => {
    const leave = await change(page, key, false, selector)
    expect(leave.middle).toEqual({ same: true, moving: true, classes: 'fade fade-leave fade-leave-active' })
    expect(leave.end).toEqual(name === 'box' ? null : { classes: '', display: 'none' })
    expect(leave.log).toEqual([`${name} before-leave`, `${name} after-leave`])

    const enter = await change(page, key, true, selector)
    expect(enter.middle.moving).toBe(true)
    expect(enter.middle.classes).toContain('fade-enter-active')
    expect(enter.end).toEqual({ classes: '', display: 'block' })
    expect(enter.log).toEqual([`${name} before-enter`, `${name} after-enter`])
  })

  it('moves the rest of a list while an item leaves', async () => {
    const result = await page.evaluate(async () => {
      const { app } = globalThis as any
      const wait = (ms: number) => new Promise(done => setTimeout(done, ms))
      const last = document.querySelector('#c')!
      const from = last.getBoundingClientRect().top
      app.log.length = 0
      app.items.value = ['b', 'c']
      await wait(60)
      const middle = { top: last.getBoundingClientRect().top, move: last.classList.contains('fade-move'), leaving: !!document.querySelector('#a.fade-leave-active') }
      await wait(300)
      return { from, middle, to: last.getBoundingClientRect().top, same: last === document.querySelector('#c'), left: !document.querySelector('#a'), classes: last.className, log: [...app.log] }
    })
    expect(result.from - result.to).toBe(20)
    expect(result.middle.top).toBeLessThan(result.from)
    expect(result.middle.top).toBeGreaterThan(result.to)
    expect(result).toMatchObject({ middle: { move: true, leaving: true }, same: true, left: true, classes: '', log: ['item before-leave', 'item after-leave'] })
  })
})
