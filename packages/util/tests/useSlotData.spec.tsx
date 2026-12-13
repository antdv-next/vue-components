import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, nextTick, ref } from 'vue'
import { useSlotData } from '../src/hooks/useSlotData'
import { getNodeChildren, getNodeProps } from '../src/vnode'

const Item: any = () => null

function createHost() {
  const convert = vi.fn((nodes: any[]) => nodes.map(node => ({
    ...getNodeProps(node, ['disabled']),
    label: getNodeChildren(node),
  }) as Record<string, any>))
  const render = vi.fn()
  const derive = vi.fn()
  const Host = defineComponent({
    props: ['extra'],
    setup(_, { slots }) {
      const { data, activate } = useSlotData<any>(slots, convert)
      // Reading it in setup must not call the slot
      expect(data.value).toEqual([])
      const derived = computed(() => {
        derive()
        return data.value.map(item => ({ ...item }))
      })
      return () => {
        render()
        activate()
        return <ul>{derived.value.map(item => <li data-disabled={String(item.disabled)} title={item.title}>{item.label}</li>)}</ul>
      }
    },
  })
  return { Host, convert, render, derive }
}

describe('useSlotData', () => {
  it('follows a value captured by the slot function, rendering once per change', async () => {
    const { Host, render } = createHost()
    const item = ref({ name: 'a', off: false })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(() => {
      const { name, off } = item.value
      return <Host>{{ default: () => [<Item disabled={off}>{{ default: () => name }}</Item>] }}</Host>
    })
    expect(wrapper.html()).toContain('<li data-disabled="false">a</li>')
    expect(render).toHaveBeenCalledTimes(1)

    item.value = { name: 'b', off: true }
    await nextTick()
    expect(wrapper.html()).toContain('<li data-disabled="true">b</li>')
    expect(render).toHaveBeenCalledTimes(2)
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })

  it('follows state read inside the slot', async () => {
    const { Host } = createHost()
    const name = ref('a')
    const wrapper = mount(Host, { slots: { default: () => [<Item>{{ default: () => [name.value] }}</Item>] } })
    name.value = 'b'
    await nextTick()
    expect(wrapper.text()).toBe('b')
  })

  it('follows a slot that shows up and goes away', async () => {
    const { Host } = createHost()
    const on = ref(false)
    const wrapper = mount(() => <Host v-slots={on.value ? { default: () => [<Item title="a" />] } : {}} />)
    expect(wrapper.findAll('li')).toHaveLength(0)
    on.value = true
    await nextTick()
    expect(wrapper.findAll('li')).toHaveLength(1)
    on.value = false
    await nextTick()
    expect(wrapper.findAll('li')).toHaveLength(0)
  })

  it('keeps the data when the parent re-renders with equal nodes', async () => {
    const { Host, convert, derive } = createHost()
    const tick = ref(0)
    mount(() => <Host extra={tick.value}>{{ default: () => [<Item title="a">plain</Item>] }}</Host>)
    tick.value += 1
    await nextTick()
    expect(convert).toHaveBeenCalledTimes(3)
    expect(derive).toHaveBeenCalledTimes(1)
  })

  it('treats any other node as changed', async () => {
    const { Host, derive } = createHost()
    const tick = ref(0)
    mount(() => <Host extra={tick.value}>{{ default: () => [<Item title="a"><b>plain</b></Item>] }}</Host>)
    tick.value += 1
    await nextTick()
    expect(derive).toHaveBeenCalledTimes(2)
  })
})

describe('getNodeProps', () => {
  it('reads props the way a template writes them', () => {
    expect(getNodeProps(<Item disabled="" disable-checkbox="" data-a-b="" tree-icon="x" title="" /> as any, ['disabled', 'disableCheckbox'])).toEqual({
      'disabled': true,
      'disableCheckbox': true,
      'data-a-b': '',
      'treeIcon': 'x',
      'title': '',
    })
  })
})
