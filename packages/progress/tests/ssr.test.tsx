// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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
  return { ...vue, circles, renderToString }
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

  it('are unique on the server and kept by hydration', async () => {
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
})
