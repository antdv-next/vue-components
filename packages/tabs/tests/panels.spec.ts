import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, onUnmounted } from 'vue'
import { find, findAll, getItems, mockLayout, mountTabs, settle } from './utils'

let mounted: Awaited<ReturnType<typeof mountTabs>> | undefined

async function render(props: Record<string, any>) {
  return mounted = await mountTabs(props)
}

function panels() {
  return findAll('[role="tabpanel"]').map((el) => {
    const key = el.id.split('-').pop()
    return `${key}${el.style.display === 'none' ? ' none' : ''}${el.classList.contains('vc-tabs-content-hidden') ? ' hidden' : ''}`
  })
}

function getMotion() {
  const calls: string[] = []
  const key = (el: Element) => el.id.split('-').pop()
  return {
    calls,
    motion: {
      name: 'fade',
      css: false,
      onBeforeEnter: (el: Element) => calls.push(`beforeEnter ${key(el)}`),
      onEnter: (el: Element, done: () => void) => {
        calls.push(`enter ${key(el)}`)
        setTimeout(done, 100)
      },
      onAfterEnter: (el: Element) => calls.push(`afterEnter ${key(el)}`),
      onBeforeLeave: (el: Element) => calls.push(`beforeLeave ${key(el)}`),
      onLeave: (el: Element, done: () => void) => {
        calls.push(`leave ${key(el)}`)
        setTimeout(done, 100)
      },
      onAfterLeave: (el: Element) => calls.push(`afterLeave ${key(el)}`),
    },
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  mockLayout(1000)
})

afterEach(() => {
  mounted?.wrapper.unmount()
  mounted = undefined
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('panels', () => {
  it('are rendered once visited, and hidden then', async () => {
    const { state } = await render({ items: getItems(3), activeKey: '1' })
    expect(panels()).toEqual(['1'])
    state.activeKey = '3'
    await settle()
    expect(panels()).toEqual(['1 none hidden', '3'])
    expect(findAll('[role="tabpanel"]').map(el => [el.tabIndex, el.getAttribute('aria-hidden')])).toEqual([[-1, 'true'], [0, 'false']])
    state.activeKey = '2'
    await settle()
    expect(panels()).toEqual(['1 none hidden', '2', '3 none hidden'])
    state.items = state.items.slice(1)
    await settle()
    expect(panels()).toEqual(['2', '3 none hidden'])
  })

  it('are removed with `destroyOnHidden`, of the tabs or of one', async () => {
    const unmounted = vi.fn()
    const Content = defineComponent({
      setup() {
        onUnmounted(unmounted)
        return () => h('b', 'content')
      },
    })
    const { state } = await render({ items: getItems(3).map(item => item.key === '1' ? { ...item, children: () => h(Content) } : item), activeKey: '1', destroyOnHidden: true })
    expect(find('[role="tabpanel"]').textContent).toBe('content')
    state.activeKey = '2'
    await settle()
    expect(panels()).toEqual(['2'])
    expect(unmounted).toHaveBeenCalledTimes(1)
    state.destroyOnHidden = undefined
    state.items = state.items.map((item: any) => ({ ...item, destroyOnHidden: item.key === '2' }))
    state.activeKey = '3'
    await settle()
    expect(panels().filter(panel => panel.startsWith('2'))).toEqual([])
    state.activeKey = '1'
    await settle()
    expect(panels()).toEqual(['1', '3 none hidden'])
  })

  it('have no motion by default', async () => {
    const { state } = await render({ items: getItems(2), activeKey: '1' })
    expect(find('.vc-tabs-body').classList).not.toContain('vc-tabs-body-animated')
    // Which does not include the panels
    state.animated = true
    await settle()
    expect(find('.vc-tabs-body').classList).not.toContain('vc-tabs-body-animated')
    state.animated = { tabPane: true, tabPaneMotion: { name: 'fade' } }
    await settle()
    expect(find('.vc-tabs-body').classList).toContain('vc-tabs-body-animated')
    expect(find('[role="tabpanel"]').textContent).toBe('Content 1')
  })
})

describe('animated panels', () => {
  it('run the hooks once each, and stay visible until they left', async () => {
    const { motion, calls } = getMotion()
    const { state } = await render({ items: getItems(2), activeKey: '1', animated: { tabPane: true, tabPaneMotion: motion } })
    expect(calls).toEqual([])
    expect(panels()).toEqual(['1'])

    for (const [next, prev] of [['2', '1'], ['1', '2'], ['2', '1']]) {
      calls.length = 0
      state.activeKey = next
      await settle(50)
      expect(calls.toSorted()).toEqual([`beforeEnter ${next}`, `beforeLeave ${prev}`, `enter ${next}`, `leave ${prev}`])
      expect(panels()).toEqual(['1', '2'])
      expect(find(`#vc-tabs-test-panel-${next}`).className).toBe('vc-tabs-content vc-tabs-content-active')
      expect(find(`#vc-tabs-test-panel-${prev}`).className).toBe('vc-tabs-content')
      await settle(100)
      expect(calls.slice(4).toSorted()).toEqual([`afterEnter ${next}`, `afterLeave ${prev}`])
      expect(panels()).toEqual(['1', '2'].map(key => key === next ? key : `${key} none`))
    }
  })

  it.each([
    ['destroyOnHidden', { destroyOnHidden: true }],
    ['destroyOnHidden and forceRender', { destroyOnHidden: true, forceRender: true }],
    ['forceRender', { forceRender: true }],
  ])('run the hooks once with %s', async (_name, extra) => {
    const { motion, calls } = getMotion()
    const { state } = await render({ items: getItems(2, extra), activeKey: '1', animated: { tabPane: true, tabPaneMotion: motion } })
    const kept = 'forceRender' in extra
    expect(panels()).toEqual(kept ? ['1', '2 none'] : ['1'])
    for (const [next, prev] of [['2', '1'], ['1', '2']]) {
      calls.length = 0
      state.activeKey = next
      await settle(50)
      expect(calls.toSorted()).toEqual([`beforeEnter ${next}`, `beforeLeave ${prev}`, `enter ${next}`, `leave ${prev}`])
      expect(findAll('[role="tabpanel"]')).toHaveLength(2)
      await settle(100)
      expect(calls.slice(4).toSorted()).toEqual([`afterEnter ${next}`, `afterLeave ${prev}`])
      expect(panels()).toEqual(kept ? ['1', '2'].map(key => key === next ? key : `${key} none`) : [next])
    }
  })

  it('come back while they leave', async () => {
    const { motion } = getMotion()
    const { state } = await render({ items: getItems(2), activeKey: '1', animated: { tabPane: true, tabPaneMotion: motion } })
    state.activeKey = '2'
    await settle(50)
    state.activeKey = '1'
    await settle(300)
    expect(panels()).toEqual(['1', '2 none'])
  })

  it('are removed with their tabs', async () => {
    const { motion } = getMotion()
    const { state } = await render({ items: getItems(3), activeKey: '1', animated: { tabPane: true, tabPaneMotion: motion } })
    state.items = state.items.slice(1)
    state.activeKey = '2'
    await settle(50)
    await settle(300)
    expect(panels()).toEqual(['2'])
  })
})
