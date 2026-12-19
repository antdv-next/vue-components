import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Menu from '../src'

describe('menu item hover', () => {
  it('follows a later change of `disabled`', async () => {
    const onMouseEnter = vi.fn()
    const items = (disabled: boolean) => [{ key: 'a', label: 'A', disabled, onMouseEnter }]
    const wrapper = mount(Menu as any, { props: { items: items(false) } })
    const item = () => wrapper.find('li[role="menuitem"]')
    const active = () => item().classes().some(cls => cls.endsWith('-item-active'))

    await item().trigger('mouseenter')
    expect(onMouseEnter).toHaveBeenCalledTimes(1)
    expect(active()).toBe(true)
    await item().trigger('mouseleave')
    expect(active()).toBe(false)

    await wrapper.setProps({ items: items(true) } as any)
    await nextTick()
    await item().trigger('mouseenter')
    expect(onMouseEnter).toHaveBeenCalledTimes(1)
    expect(active()).toBe(false)

    await wrapper.setProps({ items: items(false) } as any)
    await nextTick()
    await item().trigger('mouseenter')
    expect(onMouseEnter).toHaveBeenCalledTimes(2)
    expect(active()).toBe(true)
    wrapper.unmount()
  })
})
