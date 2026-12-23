import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { activeKey, find, findAll, fire, flush, getItems, mockLayout, mountTabs, resize, settle, texts } from './utils'

const DOWN = 40
const UP = 38
const ENTER = 13
const SPACE = 32
const ESC = 27

let mounted: Awaited<ReturnType<typeof mountTabs>> | undefined
let layout: ReturnType<typeof mockLayout>

async function render(props: Record<string, any>) {
  return mounted = await mountTabs({ more: { trigger: 'click' }, ...props })
}

const more = () => find('.vc-tabs-nav-more')
const isOpen = () => more().getAttribute('aria-expanded') === 'true'
const options = () => texts('.vc-tabs-dropdown-menu-item > span')

async function click(el: Element) {
  fire(el, 'click')
  await settle(200)
}

async function press(which: number) {
  const event = fire(more(), 'keydown', { which, keyCode: which })
  await settle(200)
  return event
}

beforeEach(() => {
  vi.useFakeTimers()
  // Without room for the operations: tab 1, 2 and 3 of 6
  layout = mockLayout(3 * 100 + 40)
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  mounted?.wrapper.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('more tabs', () => {
  it('are shown only when some do not fit', async () => {
    const { state } = await render({ items: getItems(6) })
    expect(find('.vc-tabs-nav-operations').className).toBe('vc-tabs-nav-operations')
    expect(more().style.visibility).toBe('')
    expect(more().textContent).toBe('More')
    expect(more().id).toBe('vc-tabs-test-more')
    expect(more().getAttribute('aria-controls')).toBe('vc-tabs-test-more-popup')
    expect(find('.vc-tabs-nav-wrap').className).toBe('vc-tabs-nav-wrap vc-tabs-nav-wrap-ping-right')

    layout.containerSize = 1000
    await resize()
    expect(find('.vc-tabs-nav-operations').className).toBe('vc-tabs-nav-operations vc-tabs-nav-operations-hidden')
    expect(more().style.visibility).toBe('hidden')
    expect(more().style.order).toBe('1')
    expect(find('.vc-tabs-nav-wrap').className.trim()).toBe('vc-tabs-nav-wrap')

    layout.containerSize = 340
    state.more = { trigger: 'click', icon: h('i', '…') }
    state.tabBarGutter = 8
    await resize()
    expect(more().innerHTML.replace(/<!--.*?-->/g, '')).toBe('<i>…</i>')
    expect(more().style.marginInlineStart).toBe('8px')
  })

  it('open in a menu, where a click activates one', async () => {
    const onTabClick = vi.fn()
    const onChange = vi.fn()
    await render({ items: getItems(6, { icon: 'i' }), onTabClick, onChange, popupClassName: 'popup', styles: { popup: { color: 'red' } } })
    expect(find('.vc-tabs-dropdown')).toBeNull()

    await click(more())
    expect(isOpen()).toBe(true)
    expect(find('.vc-tabs-dropdown').classList).toContain('popup')
    expect(find('.vc-tabs-dropdown').style.color).toBe('red')
    expect(options()).toEqual(['Tab 4', 'Tab 5', 'Tab 6'])
    const option = findAll('.vc-tabs-dropdown-menu-item')[1]
    expect(option.id).toBe('vc-tabs-test-more-popup-5')
    expect(option.getAttribute('role')).toBe('option')
    expect(option.getAttribute('aria-controls')).toBe('vc-tabs-test-panel-5')

    await click(option)
    expect(onTabClick.mock.calls).toEqual([['5', expect.any(Event)]])
    expect(onChange.mock.calls).toEqual([['5']])
    expect(activeKey()).toBe('5')
    expect(isOpen()).toBe(false)
  })

  it('open by the pointer without a trigger', async () => {
    await render({ items: getItems(6), more: undefined })
    fire(more(), 'mouseenter')
    await settle(200)
    expect(isOpen()).toBe(true)
    fire(more(), 'mouseleave')
    await settle(200)
    expect(isOpen()).toBe(false)
  })

  it('are selected with the keyboard on the button', async () => {
    const items = getItems(6)
    const onTabClick = vi.fn()
    const selected = () => findAll('.vc-tabs-dropdown-menu-item-selected').map(el => el.textContent!.trim())
    await render({ items: items.map(item => ({ ...item, disabled: item.key === '5' })), onTabClick })

    expect((await press(DOWN)).defaultPrevented).toBe(true)
    expect(isOpen()).toBe(true)
    expect(selected()).toEqual([])
    await press(DOWN)
    expect(selected()).toEqual(['Tab 4'])
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith(false)
    await press(DOWN)
    expect(selected()).toEqual(['Tab 6'])
    await press(DOWN)
    expect(selected()).toEqual(['Tab 4'])
    await press(UP)
    expect(selected()).toEqual(['Tab 6'])

    const event = await press(ENTER)
    expect(onTabClick.mock.calls).toEqual([['6', event]])
    expect(activeKey()).toBe('6')

    await press(ESC)
    expect(isOpen()).toBe(false)
    expect((await press(SPACE)).defaultPrevented).toBe(true)
    expect(isOpen()).toBe(true)
    expect(selected()).toEqual([])
  })

  it('can be removed, unless they are disabled or not closable', async () => {
    const onEdit = vi.fn()
    const items = getItems(7).map(item => ({ ...item, disabled: item.key === '5', closable: item.key === '6' ? false : undefined, closeIcon: item.key === '7' ? h('i', 'c') : undefined }))
    const { state } = await render({ items, editable: { onEdit }, locale: { removeAriaLabel: 'weg' } })
    state.editable = {
      onEdit: (type: string, info: any) => {
        onEdit(type, info)
        state.items = state.items.filter((item: any) => item.key !== info.key)
      },
    }
    await settle()
    await click(more())
    expect(options()).toEqual(['Tab 4', 'Tab 5', 'Tab 6', 'Tab 7'])
    const buttons = () => findAll('.vc-tabs-dropdown-menu-item-remove')
    expect(buttons().map(el => el.parentElement!.firstElementChild!.textContent)).toEqual(['Tab 4', 'Tab 7'])
    expect(buttons().map(el => el.textContent)).toEqual(['×', 'c'])
    expect(buttons()[0].getAttribute('aria-label')).toBe('weg')

    await click(buttons()[0])
    expect(onEdit.mock.calls).toEqual([['remove', { key: '4', event: expect.any(Event) }]])
    // Neither closed nor activated
    expect(isOpen()).toBe(true)
    expect(activeKey()).toBe('1')
    expect(options()).toEqual(['Tab 5', 'Tab 6', 'Tab 7'])
  })

  it('follow their items while open', async () => {
    const { state } = await render({ items: getItems(5) })
    await click(more())
    expect(options()).toEqual(['Tab 4', 'Tab 5'])
    state.items = [...getItems(4), { key: '5', label: h('b', 'five') }, { key: '6', label: 'six', disabled: true }]
    await resize()
    expect(options()).toEqual(['Tab 4', 'five', 'six'])
    expect(findAll('.vc-tabs-dropdown-menu-item')[2].getAttribute('aria-disabled')).toBe('true')
  })
})

describe('more.popupRender', () => {
  it('gets the menu, the tabs in it and a way to close', async () => {
    let info: any
    const popupRender = vi.fn((menu: any, i: any) => {
      info = i
      return [h('em', { class: 'header' }, 'header'), menu]
    })
    const { state } = await render({ items: getItems(6), more: { trigger: 'click', popupRender } })
    await click(more())
    expect(find('.header').textContent).toBe('header')
    expect(options()).toEqual(['Tab 4', 'Tab 5', 'Tab 6'])
    expect(info.restTabs.map((item: any) => item.key)).toEqual(['4', '5', '6'])

    await click(findAll('.vc-tabs-dropdown-menu-item')[0])
    expect(activeKey()).toBe('4')
    expect(isOpen()).toBe(false)

    await click(more())
    expect(isOpen()).toBe(true)
    info.onClose()
    await settle(200)
    expect(isOpen()).toBe(false)

    state.more = { trigger: 'click', popupRender: () => h('b', { class: 'own' }, 'own') }
    await settle()
    await click(more())
    expect(find('.own').textContent).toBe('own')
  })
})

describe('more', () => {
  it('passes the options of a dropdown', async () => {
    const container = document.body.appendChild(document.createElement('div'))
    await render({ items: getItems(6), more: { trigger: 'click', placement: 'bottomRight', overlayClassName: 'over' }, getPopupContainer: () => container })
    await click(more())
    expect(container.querySelector('.vc-tabs-dropdown')).toBeTruthy()
    expect(find('.vc-tabs-dropdown').classList).toContain('over')
    expect(find('.vc-tabs-dropdown').className).toContain('Right')
  })

  it('reports `onOpenChange`', async () => {
    const onOpenChange = vi.fn()
    await render({ items: getItems(6), more: { trigger: 'click', onOpenChange } })
    await click(more())
    expect(onOpenChange.mock.calls).toEqual([[true]])
    expect(isOpen()).toBe(true)
    await click(more())
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
    expect(isOpen()).toBe(false)
  })

  it('is right to left', async () => {
    await render({ items: getItems(6), direction: 'rtl' })
    await click(more())
    expect(find('.vc-tabs-dropdown').classList).toContain('vc-tabs-dropdown-rtl')
  })

  it('has a button to add beside it when tabs do not fit', async () => {
    const onEdit = vi.fn()
    await render({ items: getItems(6), editable: { onEdit } })
    expect(find('.vc-tabs-nav-list .vc-tabs-nav-add').style.visibility).toBe('hidden')
    fire(find('.vc-tabs-nav-operations .vc-tabs-nav-add'), 'click')
    await flush()
    expect(onEdit.mock.calls).toEqual([['add', { event: expect.any(Event) }]])
  })
})
