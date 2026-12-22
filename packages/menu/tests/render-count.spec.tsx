import type { ComponentPublicInstance } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, reactive } from 'vue'
import Menu, { MenuItem, SubMenu } from '../src'

let updates: string[] = []
let wrapper: ReturnType<typeof mount> | undefined

function mountCounted(render: () => any) {
  updates = []
  wrapper = mount({ render }, {
    attachTo: document.body,
    global: {
      mixins: [{
        beforeUpdate(this: ComponentPublicInstance) {
          updates.push(this.$options.name || 'Anonymous')
        },
      }],
    },
  })
  return wrapper
}

async function flush() {
  await vi.advanceTimersByTimeAsync(100)
  await nextTick()
}

function range(n: number) {
  return Array.from({ length: n }, (_, i) => i)
}

function countItems() {
  return updates.filter(name => name === 'InternalMenuItem').length
}

function flatItems(n: number) {
  return range(n).map(i => ({ key: `item-${i}`, label: `Item ${i}` }))
}

function nestedItems() {
  return range(5).map(i => ({
    key: `sub-${i}`,
    label: `Sub ${i}`,
    children: range(10).map(j => ({ key: `sub-${i}-${j}`, label: `Item ${i}-${j}` })),
  }))
}

describe('menu render count', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('hover and select only re-render the items that change', async () => {
    mountCounted(() => h(Menu, { mode: 'inline', items: flatItems(50) }))
    await flush()
    const items = wrapper!.findAll('.vc-menu-root > .vc-menu-item')
    expect(items).toHaveLength(50)

    updates = []
    await items[0].trigger('mouseenter')
    await flush()
    expect(countItems()).toBe(1)
    expect(items[0].classes()).toContain('vc-menu-item-active')

    updates = []
    await items[0].trigger('mouseleave')
    await items[1].trigger('mouseenter')
    await flush()
    expect(countItems()).toBe(2)
    expect(wrapper!.findAll('.vc-menu-item-active').map(item => item.text())).toEqual(['Item 1'])

    updates = []
    await items[1].trigger('click')
    await flush()
    expect(countItems()).toBe(1)

    updates = []
    await items[2].trigger('click')
    await flush()
    expect(countItems()).toBe(2)
    expect(wrapper!.findAll('.vc-menu-item-selected').map(item => item.text())).toEqual(['Item 2'])
  })

  it('hovering a nested item does not re-render other levels', async () => {
    mountCounted(() => h(Menu, {
      mode: 'inline',
      items: nestedItems(),
      defaultOpenKeys: range(5).map(i => `sub-${i}`),
    }))
    await flush()
    const items = wrapper!.findAll('.vc-menu-sub .vc-menu-item')
    expect(items).toHaveLength(50)

    updates = []
    await items[0].trigger('mouseenter')
    await flush()
    expect(countItems()).toBe(1)
    expect(updates).not.toContain('InternalSubMenu')
    expect(items[0].classes()).toContain('vc-menu-item-active')
  })

  it('toggling a submenu does not re-render its siblings', async () => {
    mountCounted(() => h(Menu, {
      mode: 'inline',
      items: nestedItems(),
      defaultOpenKeys: ['sub-1', 'sub-2'],
    }))
    await flush()

    updates = []
    await wrapper!.findAll('.vc-menu-submenu-title')[0].trigger('click')
    await flush()
    expect(updates.filter(name => name === 'InternalSubMenu')).toHaveLength(1)
    expect(countItems()).toBe(0)
    expect(wrapper!.findAll('.vc-menu-submenu-open')).toHaveLength(3)
  })

  it('follows in-place changes of controlled keys at every level', async () => {
    const state = reactive({ selectedKeys: ['sub-0-0'], openKeys: ['sub-0'] })
    mountCounted(() => h(Menu, {
      mode: 'inline',
      items: nestedItems(),
      selectedKeys: state.selectedKeys,
      openKeys: state.openKeys,
      multiple: true,
    }))
    await flush()
    expect(wrapper!.findAll('.vc-menu-item-selected').map(item => item.text())).toEqual(['Item 0-0'])

    state.selectedKeys.push('sub-1-3')
    state.openKeys.push('sub-1')
    await flush()
    expect(wrapper!.findAll('.vc-menu-item-selected').map(item => item.text())).toEqual(['Item 0-0', 'Item 1-3'])
    expect(wrapper!.findAll('.vc-menu-submenu-open')).toHaveLength(2)
    expect(wrapper!.findAll('.vc-menu-submenu-selected')).toHaveLength(2)

    state.selectedKeys.splice(0, 1)
    await flush()
    expect(wrapper!.findAll('.vc-menu-item-selected').map(item => item.text())).toEqual(['Item 1-3'])
    expect(wrapper!.findAll('.vc-menu-submenu-selected')).toHaveLength(1)
  })

  it('still refreshes slots and static config of every item with the parent', async () => {
    let label = 'before'
    const state = reactive({ tick: 0, disabled: false })
    mountCounted(() => {
      void state.tick
      return h(Menu, { mode: 'inline', disabled: state.disabled, openKeys: ['sub'] }, () => [
        h(MenuItem, { key: 'a' }, () => label),
        h(SubMenu, { key: 'sub', title: 'Sub' }, () => [
          h(MenuItem, { key: 'b' }, () => label),
        ]),
      ])
    })
    await flush()

    label = 'after'
    state.tick += 1
    await flush()
    expect(wrapper!.findAll('.vc-menu-item').map(item => item.text())).toEqual(['after', 'after'])

    state.disabled = true
    await flush()
    expect(wrapper!.findAll('.vc-menu-item-disabled')).toHaveLength(2)
    expect(wrapper!.find('.vc-menu-submenu').classes()).toContain('vc-menu-submenu-disabled')
  })
})
