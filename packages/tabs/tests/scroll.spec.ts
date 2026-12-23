import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { find, fire, getItems, mockLayout, mountTabs, resize, settle, tab, transform } from './utils'

let mounted: Awaited<ReturnType<typeof mountTabs>> | undefined
let layout: ReturnType<typeof mockLayout>

async function render(props: Record<string, any>) {
  return mounted = await mountTabs(props)
}

const wrap = () => find('.vc-tabs-nav-wrap')
const pings = () => ['left', 'right', 'top', 'bottom'].filter(side => wrap().classList.contains(`vc-tabs-nav-wrap-ping-${side}`))

async function wheel(deltaX: number, deltaY = 0) {
  const event = fire(wrap(), 'wheel', { deltaX, deltaY })
  await settle()
  return event
}

beforeEach(() => {
  vi.useFakeTimers()
  // Room for 300 of 600
  layout = mockLayout(340)
})

afterEach(() => {
  mounted?.wrapper.unmount()
  mounted = undefined
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('wheel', () => {
  it('scrolls within the range, and only then keeps the page from it', async () => {
    const onTabScroll = vi.fn()
    await render({ items: getItems(6), onTabScroll })
    expect(transform()).toBe('translate(0px, 0px)')
    expect(pings()).toEqual(['right'])

    expect((await wheel(120)).defaultPrevented).toBe(true)
    expect(transform()).toBe('translate(-120px, 0px)')
    expect(pings()).toEqual(['left', 'right'])
    expect(onTabScroll).toHaveBeenLastCalledWith({ direction: 'right' })

    await wheel(0, 1000)
    expect(transform()).toBe('translate(-300px, 0px)')
    expect(pings()).toEqual(['left'])

    await wheel(-100)
    expect(transform()).toBe('translate(-200px, 0px)')
    expect(onTabScroll.mock.lastCall).toEqual([{ direction: 'left' }])
  })

  it('does nothing when all fit', async () => {
    layout.containerSize = 1000
    await render({ items: getItems(6) })
    expect((await wheel(50)).defaultPrevented).toBe(false)
    expect(transform()).toBe('translate(0px, 0px)')
    expect(pings()).toEqual([])
  })

  it('scrolls vertical tabs', async () => {
    const onTabScroll = vi.fn()
    await render({ items: getItems(6), tabPosition: 'left', onTabScroll })
    expect(pings()).toEqual(['bottom'])
    await wheel(0, 50)
    expect(transform()).toBe('translate(0px, -50px)')
    expect(pings()).toEqual(['top', 'bottom'])
    expect(onTabScroll).toHaveBeenLastCalledWith({ direction: 'bottom' })
    await wheel(0, -20)
    expect(onTabScroll.mock.lastCall).toEqual([{ direction: 'top' }])
  })

  it('has no transition until it stops', async () => {
    await render({ items: getItems(6) })
    await settle(200)
    expect(find('.vc-tabs-nav-list').style.transition).toBe('')
    fire(wrap(), 'wheel', { deltaX: 10, deltaY: 0 })
    await settle(10)
    expect(find('.vc-tabs-nav-list').style.transition).toContain('none')
    await settle(200)
    expect(find('.vc-tabs-nav-list').style.transition).toBe('')
  })
})

describe('touch', () => {
  const touch = (el: EventTarget, type: string, x = 0, y = 0) => fire(el as Element, type, { touches: [{ screenX: x, screenY: y }] })

  it('drags the tabs, which go on moving after a swipe', async () => {
    await render({ items: getItems(6) })
    touch(wrap(), 'touchstart', 200)
    await settle(20)
    touch(document, 'touchmove', 170)
    await settle(20)
    expect(transform()).toBe('translate(-30px, 0px)')
    touch(document, 'touchmove', 130)
    await settle(1)
    expect(transform()).toBe('translate(-70px, 0px)')
    touch(document, 'touchend')
    await settle(200)
    const moved = Number.parseFloat(transform().slice('translate('.length))
    expect(moved).toBeLessThan(-70)
    // A touch stops it
    touch(wrap(), 'touchstart', 0)
    await settle(200)
    expect(Number.parseFloat(transform().slice('translate('.length))).toBe(moved)
    touch(document, 'touchend')
  })

  it('stops listening once unmounted', async () => {
    const { wrapper } = await render({ items: getItems(6) })
    const remove = vi.spyOn(document, 'removeEventListener')
    wrapper.unmount()
    mounted = undefined
    expect(remove.mock.calls.map(([type]) => type)).toEqual(expect.arrayContaining(['touchmove', 'touchend']))
  })
})

describe('scroll into view', () => {
  it('follows the active and the focused tab', async () => {
    const { state } = await render({ items: getItems(6), activeKey: '1' })
    state.activeKey = '5'
    await settle()
    expect(transform()).toBe('translate(-200px, 0px)')
    state.activeKey = '2'
    await settle()
    expect(transform()).toBe('translate(-100px, 0px)')

    tab('6').focus()
    await settle()
    expect(transform()).toBe('translate(-300px, 0px)')
    // The mouse does not scroll before it has clicked
    fire(tab('1'), 'mousedown', { button: 0 })
    tab('1').focus()
    await settle()
    expect(transform()).toBe('translate(-300px, 0px)')
  })

  it('stays in the range when the size changes', async () => {
    await render({ items: getItems(6), defaultActiveKey: '6' })
    expect(transform()).toBe('translate(-300px, 0px)')
    layout.containerSize = 540
    await resize()
    expect(transform()).toBe('translate(-100px, 0px)')
    layout.containerSize = 1000
    await resize()
    expect(transform()).toBe('translate(0px, 0px)')
  })

  it('scrolls the other way in rtl', async () => {
    await render({ items: getItems(6), direction: 'rtl' })
    await wheel(-120)
    expect(transform()).toBe('translate(120px, 0px)')
    expect(pings()).toContain('left')
  })
})
