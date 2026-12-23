import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Input from '../src'

describe('input props reads', () => {
  // Vapor has no render function, so there is no `renderTracked` hook to count with
  it.runIf(!(Input as any).__vapor)('does not enumerate the reactive props when rendering', async () => {
    const tracked: string[] = []
    const value = ref('a')
    const wrapper = mount(() => <Input value={value.value} />, {
      global: {
        mixins: [{ renderTracked: (e: any) => { tracked.push(e.type) } }],
      },
    })
    tracked.length = 0
    value.value = 'b'
    await nextTick()
    expect(wrapper.find('input').element.value).toBe('b')
    expect(tracked.length).toBeGreaterThan(0)
    expect(tracked).not.toContain('iterate')
  })

  it('updates native attributes that only the rest props carry', async () => {
    const wrapper = mount(Input, {
      props: { value: 'a', placeholder: 'first', name: 'n1' } as any,
    })
    const input = wrapper.find('input')
    expect(input.attributes()).toMatchObject({ placeholder: 'first', name: 'n1' })

    await wrapper.setProps({ placeholder: 'second', name: undefined } as any)
    expect(input.attributes('placeholder')).toBe('second')
    expect(input.attributes('name')).toBeUndefined()
  })

  it('updates the native attributes from a parent state', async () => {
    const placeholder = ref('first')
    const onFocus = vi.fn()
    const wrapper = mount(() => <Input placeholder={placeholder.value} autoFocus onFocus={onFocus} />)
    placeholder.value = 'second'
    await nextTick()
    expect(wrapper.find('input').attributes('placeholder')).toBe('second')
    await wrapper.find('input').trigger('focus')
    expect(onFocus).toHaveBeenCalledTimes(1)
  })
})
