import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import Trigger from '../src'

const Target = defineComponent({
  setup(_, { expose }) {
    const root = shallowRef<HTMLElement>()
    expose({ nativeElement: root })
    return () => h('button', { ref: root })
  },
})

describe('trigger render count', () => {
  it.each([['an element', 'button'], ['a component', Target]])('renders once on mount around %s', async (_, target) => {
    const child = vi.fn(() => h(target as any))
    const wrapper = mount(Trigger as any, { props: { popup: 'popup', action: ['click'] }, slots: { default: child } })
    await nextTick()
    await nextTick()
    expect(child).toHaveBeenCalledTimes(1)

    await wrapper.find('button').trigger('click')
    await nextTick()
    expect(document.body.textContent).toContain('popup')
    wrapper.unmount()
  })
})
