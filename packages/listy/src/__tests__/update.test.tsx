import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import Listy from '../List.vue'

const group = { key: (item: any) => item.group, title: (key: string) => h('b', `group-${key}`) }

let wrapper: ReturnType<typeof mount>

function mountList(props: Record<string, any>) {
  wrapper = mount(Listy as any, {
    props: {
      rowKey: 'id',
      height: 200,
      itemHeight: 20,
      itemRender: (item: any) => h('span', item.name),
      ...props,
    },
  })
}

describe('listy updates', () => {
  afterEach(() => wrapper.unmount())

  it.each([true, false])('shows the new groups after items are replaced (virtual: %s)', async (virtual) => {
    mountList({ virtual, group, items: [{ id: 1, name: 'foo', group: 'A' }] })
    await nextTick()
    expect(wrapper.text()).toContain('group-A')

    await wrapper.setProps({ items: [{ id: 2, name: 'bar', group: 'B' }] })
    await nextTick()

    expect(wrapper.text()).toContain('group-B')
    expect(wrapper.text()).toContain('bar')
    expect(wrapper.text()).not.toContain('group-A')
    expect(wrapper.text()).not.toContain('foo')
  })

  it.each([true, false])('groups by the new key after group is replaced (virtual: %s)', async (virtual) => {
    mountList({ virtual, group, items: [{ id: 1, name: 'foo', group: 'A', other: 'Z' }] })
    await nextTick()

    await wrapper.setProps({ group: { ...group, key: (item: any) => item.other } })
    await nextTick()

    expect(wrapper.text()).toContain('group-Z')
    expect(wrapper.text()).not.toContain('group-A')
  })

  it('uses the new rowKey', async () => {
    mountList({ virtual: false, items: [{ id: 1, code: 'x', name: 'foo' }] })
    const key = () => wrapper.find('.vc-listy-item').attributes('data-key')
    const before = key()

    await wrapper.setProps({ rowKey: 'code' })

    expect(key()).not.toBe(before)
    expect(key()).toContain('x')
  })

  it.each([true, false])('renders rows with the new itemRender (virtual: %s)', async (virtual) => {
    mountList({ virtual, items: [{ id: 1, name: 'foo' }] })
    await nextTick()

    await wrapper.setProps({ itemRender: (item: any) => h('i', `new ${item.name}`) })
    await nextTick()

    expect(wrapper.text()).toContain('new foo')
  })
})
