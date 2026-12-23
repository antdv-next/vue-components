import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { activeKey, find, findAll, fire, getItems, mockLayout, mountTabs, press, settle, tab, texts } from './utils'

let mounted: Awaited<ReturnType<typeof mountTabs>> | undefined

async function render(props: Record<string, any>) {
  return mounted = await mountTabs(props)
}

const focused = () => document.activeElement!.parentElement!.dataset.nodeKey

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

describe('active key', () => {
  it('changes by a click, which is reported once', async () => {
    const onChange = vi.fn()
    const onTabClick = vi.fn()
    await render({ items: getItems(3), onChange, onTabClick })
    expect(activeKey()).toBe('1')

    tab('2').click()
    await settle()
    expect(activeKey()).toBe('2')
    expect(onChange.mock.calls).toEqual([['2']])
    expect(onTabClick.mock.calls).toEqual([['2', expect.any(MouseEvent)]])

    // Around the button, and once more on the active one
    find('[data-node-key="2"]').click()
    await settle()
    expect(onTabClick).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('stays with a controlled one', async () => {
    const onChange = vi.fn()
    const { state } = await render({ items: getItems(3), activeKey: '2', onChange })
    tab('3').click()
    await settle()
    expect(activeKey()).toBe('2')
    expect(onChange.mock.calls).toEqual([['3']])
    state.activeKey = '3'
    await settle()
    expect(activeKey()).toBe('3')
    delete state.activeKey
    await settle()
    tab('1').click()
    await settle()
    expect(activeKey()).toBe('1')
  })

  it('starts with `defaultActiveKey`', async () => {
    const { state } = await render({ items: getItems(3), defaultActiveKey: '3' })
    expect(activeKey()).toBe('3')
    state.defaultActiveKey = '1'
    await settle()
    expect(activeKey()).toBe('3')
  })

  it('does not go to a disabled tab', async () => {
    const onChange = vi.fn()
    const onTabClick = vi.fn()
    const items = getItems(3)
    await render({ items: [items[0], { ...items[1], disabled: true }, items[2]], onChange, onTabClick })
    expect(tab('2').getAttribute('aria-disabled')).toBe('true')
    expect(tab('2').hasAttribute('tabindex')).toBe(false)
    expect(find('[data-node-key="2"]').className).toBe('vc-tabs-tab vc-tabs-tab-disabled')
    tab('2').click()
    find('[data-node-key="2"]').click()
    await settle()
    expect(activeKey()).toBe('1')
    expect(onChange).not.toHaveBeenCalled()
    expect(onTabClick).not.toHaveBeenCalled()
  })

  it('goes to another tab when the active one is removed', async () => {
    const { state } = await render({ items: getItems(4), defaultActiveKey: '3' })
    state.items = state.items.filter((item: any) => item.key !== '2')
    await settle()
    expect(activeKey()).toBe('3')
    state.items = state.items.filter((item: any) => item.key !== '3')
    await settle()
    expect(['1', '4']).toContain(activeKey())
    state.items = []
    await settle()
    state.items = getItems(2)
    await settle()
    expect(activeKey()).toBe('1')
  })
})

describe('keyboard', () => {
  const disabled = (keys: string[], count = 4) => getItems(count).map(item => ({ ...item, disabled: keys.includes(item.key) }))

  it('moves the focus with the arrow keys, Home and End, and skips disabled tabs', async () => {
    await render({ items: disabled(['2']) })
    tab('1').focus()
    await settle()
    expect(find('[data-node-key="1"]').className).toBe('vc-tabs-tab vc-tabs-tab-active vc-tabs-tab-focus')
    expect(tab('1').querySelector('[aria-live="polite"]')!.textContent).toMatch(/^\s*Tab 1 of 3\s*$/)

    await press(tab('1'), 'ArrowRight')
    expect(focused()).toBe('3')
    expect(findAll('.vc-tabs-tab-focus').map(el => el.dataset.nodeKey)).toEqual(['3'])
    await press(tab('3'), 'ArrowRight')
    expect(focused()).toBe('4')
    await press(tab('4'), 'ArrowRight')
    expect(focused()).toBe('1')
    await press(tab('1'), 'ArrowLeft')
    expect(focused()).toBe('4')
    expect((await press(tab('4'), 'Home')).defaultPrevented).toBe(true)
    expect(focused()).toBe('1')
    expect((await press(tab('1'), 'End')).defaultPrevented).toBe(true)
    expect(focused()).toBe('4')
    // Not along this axis
    expect((await press(tab('4'), 'ArrowUp')).defaultPrevented).toBe(true)
    await press(tab('4'), 'ArrowDown')
    expect(focused()).toBe('4')
    // Only the focus moved
    expect(activeKey()).toBe('1')
  })

  it('turns around in rtl', async () => {
    await render({ items: getItems(3), direction: 'rtl' })
    tab('1').focus()
    await settle()
    await press(tab('1'), 'ArrowLeft')
    expect(focused()).toBe('2')
    await press(tab('2'), 'ArrowRight')
    expect(focused()).toBe('1')
  })

  it('uses up and down for vertical tabs', async () => {
    await render({ items: getItems(3), tabPosition: 'right' })
    tab('1').focus()
    await settle()
    await press(tab('1'), 'ArrowRight')
    expect(focused()).toBe('1')
    await press(tab('1'), 'ArrowDown')
    expect(focused()).toBe('2')
    await press(tab('2'), 'ArrowUp')
    expect(focused()).toBe('1')
  })

  it.each(['Enter', 'Space'])('activates the focused tab with %s', async (code) => {
    const onTabClick = vi.fn()
    const onChange = vi.fn()
    await render({ items: getItems(3), onTabClick, onChange })
    tab('1').focus()
    await settle()
    await press(tab('1'), 'ArrowRight')
    const event = await press(tab('2'), code)
    expect(event.defaultPrevented).toBe(true)
    expect(activeKey()).toBe('2')
    expect(onTabClick.mock.calls).toEqual([['2', event]])
    expect(onChange.mock.calls).toEqual([['2']])
  })

  it('has no focus class for the mouse, nor after leaving', async () => {
    await render({ items: getItems(3) })
    fire(tab('2'), 'mousedown', { button: 0 })
    tab('2').focus()
    await settle()
    expect(find('.vc-tabs-tab-focus')).toBeNull()
    fire(tab('2'), 'mouseup')
    tab('1').focus()
    await settle()
    expect(find('.vc-tabs-tab-focus')).toBeTruthy()
    tab('1').blur()
    await settle()
    expect(find('.vc-tabs-tab-focus')).toBeNull()
    expect(find('[aria-live]')).toBeNull()
  })
})

describe('editable', () => {
  /** As browsers do, but not jsdom. */
  function blurOnRemoval() {
    const removeChild = Node.prototype.removeChild
    vi.spyOn(Node.prototype, 'removeChild').mockImplementation(function (this: Node, child: any) {
      if (child.contains(document.activeElement))
        (document.activeElement as HTMLElement).blur()
      return removeChild.call(this, child)
    })
  }

  const editableItems = () => {
    const [a, b, c, d] = getItems(4)
    return [a, { ...b, closable: false }, { ...c, disabled: true }, { ...d, closeIcon: () => h('i', 'close') }]
  }

  it('has buttons to add and to remove', async () => {
    const onEdit = vi.fn()
    const { state } = await render({ items: editableItems(), editable: { onEdit } })
    expect(find('.vc-tabs').classList).toContain('vc-tabs-editable')
    expect(findAll('.vc-tabs-tab-with-remove').map(el => el.dataset.nodeKey)).toEqual(['1', '4'])
    expect(texts('.vc-tabs-tab-remove')).toEqual(['×', 'close'])
    expect(findAll('.vc-tabs-tab-remove').map(el => [el.getAttribute('type'), el.getAttribute('aria-label'), el.tabIndex])).toEqual([['button', 'remove', 0], ['button', 'remove', -1]])
    // The second one is for tabs that do not fit
    expect(texts('.vc-tabs-nav-list .vc-tabs-nav-add')).toEqual(['+'])
    expect(texts('.vc-tabs-nav-operations .vc-tabs-nav-add')).toEqual(['+'])
    expect(find('.vc-tabs-nav-add').getAttribute('aria-label')).toBe('Add tab')

    find('.vc-tabs-nav-add').click()
    expect(onEdit.mock.calls).toEqual([['add', { event: expect.any(MouseEvent) }]])
    onEdit.mockClear()
    findAll('.vc-tabs-tab-remove')[1].click()
    expect(onEdit.mock.calls).toEqual([['remove', { key: '4', event: expect.any(MouseEvent) }]])
    // The click is not one on the tab
    await settle()
    expect(activeKey()).toBe('1')

    state.editable = { onEdit, showAdd: false, removeIcon: () => h('b', 'r') }
    state.locale = { removeAriaLabel: 'weg' }
    await settle()
    expect(find('.vc-tabs-nav-add')).toBeNull()
    expect(findAll('.vc-tabs-tab-remove').map(el => el.innerHTML.replace(/<!--.*?-->/g, ''))).toEqual(['<b>r</b>', '<i>close</i>'])
    expect(find('.vc-tabs-tab-remove').getAttribute('aria-label')).toBe('weg')

    state.editable = { onEdit, addIcon: () => h('b', 'a') }
    state.locale = { addAriaLabel: 'dazu' }
    await settle()
    expect(texts('.vc-tabs-nav-add')).toEqual(['a', 'a'])
    expect(find('.vc-tabs-nav-add').getAttribute('aria-label')).toBe('dazu')

    state.editable = undefined
    await settle()
    expect(find('.vc-tabs-tab-remove')).toBeNull()
    expect(find('.vc-tabs-nav-add')).toBeNull()
  })

  it('removes with the middle button, and not a disabled one', async () => {
    const onEdit = vi.fn()
    await render({ items: editableItems(), editable: { onEdit } })
    fire(tab('3'), 'mousedown', { button: 1 })
    expect(onEdit).not.toHaveBeenCalled()
    const event = fire(tab('4'), 'mousedown', { button: 1 })
    expect(event.defaultPrevented).toBe(true)
    expect(onEdit.mock.calls).toEqual([['remove', { key: '4', event }]])
  })

  it.each([
    { by: 'the keyboard', remove: () => press(tab('2'), 'Delete'), shown: ['3'] },
    { by: 'the middle button', remove: () => fire(tab('2'), 'mousedown', { button: 1 }), shown: [] },
  ])('moves the focus when a tab is removed by $by, and blurred by that', async ({ remove, shown }) => {
    blurOnRemoval()
    const { state } = await render({ items: getItems(3) })
    state.editable = {
      onEdit: (_type: string, { key }: any) => state.items = state.items.filter((item: any) => item.key !== key),
    }
    await settle()
    tab('2').focus()
    await settle()
    await remove()
    await settle()
    expect(focused()).toBe('3')
    expect(findAll('.vc-tabs-tab-focus').map(el => el.dataset.nodeKey)).toEqual(shown)
  })

  it('does not focus a tab that was removed along with the focused one, once it is back', async () => {
    blurOnRemoval()
    const items = getItems(3)
    const { state } = await render({ items, defaultActiveKey: '1' })
    state.editable = { onEdit: () => state.items = items.slice(0, 1) }
    await settle()
    tab('2').focus()
    await settle()
    await press(tab('2'), 'Delete')
    expect(document.activeElement).toBe(document.body)
    state.items = items
    await settle()
    expect(document.activeElement).toBe(document.body)
    expect(find('.vc-tabs-tab-focus')).toBeNull()
  })

  it.each(['Delete', 'Backspace'])('removes the focused tab with %s, and focuses the next', async (code) => {
    const { state } = await render({ items: getItems(3) })
    state.editable = {
      onEdit: vi.fn((_type: string, { key }: any) => {
        state.items = state.items.filter((item: any) => item.key !== key)
      }),
    }
    await settle()
    tab('2').focus()
    await settle()
    const event = await press(tab('2'), code)
    expect(event.defaultPrevented).toBe(true)
    expect(state.editable.onEdit.mock.calls).toEqual([['remove', { key: '2', event }]])
    expect(findAll('.vc-tabs-tab').map(el => el.dataset.nodeKey)).toEqual(['1', '3'])
    expect(focused()).toBe('3')
    await press(tab('3'), code)
    expect(findAll('.vc-tabs-tab').map(el => el.dataset.nodeKey)).toEqual(['1'])
    expect(focused()).toBe('1')
  })
})
