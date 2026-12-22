// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Circle as TestedCircle } from '../src'

// Its output holds DOM templates, a server has to render the Virtual DOM one.
const isVapor = !!(TestedCircle as any).__vapor

const gradient = { '0%': '#108ee9', '100%': '#87d068' }

/** A fresh copy of the package, as loaded by the production server or client. */
async function load(target: 'server' | 'client') {
  vi.resetModules()
  if (target === 'server') {
    vi.stubGlobal('window', undefined)
  }
  const [{ Circle }, vue, { renderToString }] = await Promise.all([
    import('../src'),
    import('vue'),
    import('vue/server-renderer'),
  ])
  vi.unstubAllGlobals()
  const circles = (count: number) => () =>
    Array.from({ length: count }, (_, i) => vue.h(Circle, { key: i, percent: 25, strokeColor: gradient } as any))
  const createApp: typeof vue.createApp = (...args) => {
    const app = vue.createApp(...args)
    return isVapor ? app.use((vue as any).vaporInteropPlugin) : app
  }
  return { ...vue, createApp, circles, renderToString }
}

function getMasks() {
  const ids = Array.from(document.querySelectorAll('mask'), mask => mask.id)
  const used = Array.from(document.querySelectorAll('foreignObject'), el => el.getAttribute('mask'))
  expect(used).toEqual(ids.map(id => `url(#${id})`))
  return ids
}

describe('progress ids', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'production')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it.skipIf(isVapor)('are unique on the server and kept by hydration', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const server = await load('server')
    const html = await server.renderToString(server.createSSRApp(server.circles(3)))
    document.body.innerHTML = `<div id="app">${html}</div><div id="other"></div>`
    const serverIds = getMasks()
    expect(new Set(serverIds).size).toBe(3)

    const client = await load('client')
    const count = client.ref(3)
    client.createSSRApp(() => client.circles(count.value)()).mount('#app')
    expect(getMasks()).toEqual(serverIds)
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()

    // Later circles and other apps on the page
    count.value = 4
    await client.nextTick()
    client.createApp(client.circles(2)).mount('#other')
    const ids = getMasks()
    expect(ids).toHaveLength(6)
    expect(new Set(ids).size).toBe(6)
  })

  it('are unique across client-only apps', async () => {
    document.body.innerHTML = '<div id="app"></div><div id="other"></div>'
    const client = await load('client')
    client.createApp(client.circles(2)).mount('#app')
    client.createApp(client.circles(2)).mount('#other')
    expect(new Set(getMasks()).size).toBe(4)
  })

  it('are the same as the ones of `useId`', async () => {
    const { createSSRApp, defineComponent, h, renderToString, useId } = await load('server')
    const { default: useProgressId } = await import('../src/hooks/useId')
    const Ids = defineComponent(() => {
      const ids = [useId(), useProgressId(), useProgressId('custom'), useId()]
      return () => h('p', ids.join())
    })
    const render = (idPrefix?: string) => {
      const app = createSSRApp(() => [h(Ids), h(Ids)])
      app.config.idPrefix = idPrefix
      return renderToString(app)
    }
    expect(await render()).toContain('<p>v-0,vc_progress_v-1,custom,v-3</p><p>v-4,vc_progress_v-5,custom,v-7</p>')
    expect(await render('my')).toContain('<p>my-0,vc_progress_my-1,custom,my-3</p>')
  })

  it('work with Vue before 3.5', async () => {
    // It does not export `useId`, so importing it fails to load the package
    const sources = import.meta.glob<string>('../src/**/*.{ts,tsx,vue}', { query: '?raw', import: 'default', eager: true })
    expect(Object.keys(sources)).toContain('../src/hooks/useId.ts')
    Object.values(sources).forEach(source => expect(source).not.toMatch(/import [^;']*\buseId\b[^;']* from 'vue'/))

    const render = async (target: 'server' | 'client') => {
      const { createSSRApp, createApp, defineComponent, getCurrentInstance, h, renderToString } = await load(target)
      const { default: useProgressId } = await import('../src/hooks/useId')
      const Id = defineComponent(() => {
        // Nor does it have the ids of an instance
        Object.assign(getCurrentInstance()!, { ids: undefined })
        const id = useProgressId()
        return () => h('p', { id })
      })
      if (target === 'server') {
        return renderToString(createSSRApp(Id))
      }
      createSSRApp(Id).mount('#app')
      createApp(() => [h(Id), h(Id)]).mount('#other')
    }

    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const html = await render('server')
    expect(html).toBe('<p id="vc_progress_TEST_OR_SSR"></p>')
    document.body.innerHTML = `<div id="app">${html}</div><div id="other"></div>`
    await render('client')
    const ids = Array.from(document.querySelectorAll('p'), node => node.id)
    expect(ids[0]).toBe('vc_progress_TEST_OR_SSR')
    expect(new Set(ids).size).toBe(3)
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})
