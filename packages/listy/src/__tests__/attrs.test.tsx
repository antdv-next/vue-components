import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Listy from '../List.vue'

const items = [{ id: 1 }, { id: 2 }]

function mountListy(virtual: boolean, attrs: Record<string, any> = {}) {
  return mount(Listy, {
    props: {
      items,
      rowKey: 'id',
      virtual,
      height: 200,
      itemHeight: 20,
      itemRender: (item: { id: number }) => h('span', String(item.id)),
      classNames: { root: 'semantic-root' },
      styles: { root: { color: 'red' } },
    },
    attrs,
    attachTo: document.body,
  })
}

describe('native attributes', () => {
  it.each([true, false])('forwards native attributes to the root element (virtual: %s)', async (virtual) => {
    const onClick = vi.fn()
    const wrapper = mountListy(virtual, {
      'id': 'my-list',
      'data-testid': 'listy',
      'aria-label': 'items',
      'role': 'listbox',
      'tabindex': 0,
      onClick,
    })
    await nextTick()

    const root = wrapper.element as HTMLElement
    expect(root.classList.contains('vc-listy')).toBe(true)
    expect(root.id).toBe('my-list')
    expect(root.getAttribute('data-testid')).toBe('listy')
    expect(root.getAttribute('aria-label')).toBe('items')
    expect(root.getAttribute('role')).toBe('listbox')
    expect(root.getAttribute('tabindex')).toBe('0')

    root.click()
    expect(onClick).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it.each([true, false])('merges class and style with semantic root (virtual: %s)', async (virtual) => {
    const wrapper = mountListy(virtual, {
      class: 'custom-cls',
      style: { color: 'blue', margin: '4px' },
    })
    await nextTick()

    const root = wrapper.element as HTMLElement
    expect(root.classList.contains('vc-listy')).toBe(true)
    expect(root.classList.contains('custom-cls')).toBe(true)
    expect(root.classList.contains('semantic-root')).toBe(true)
    expect(root.style.margin).toBe('4px')
    // styles.root takes precedence over the plain style attribute
    expect(root.style.color).toBe('red')
    wrapper.unmount()
  })

  it.each([true, false])('accepts a string style attribute (virtual: %s)', async (virtual) => {
    const wrapper = mountListy(virtual, { style: 'margin: 6px; color: blue' })
    await nextTick()

    const root = wrapper.element as HTMLElement
    expect(root.style.margin).toBe('6px')
    expect(root.style.color).toBe('red')
    wrapper.unmount()
  })
})
