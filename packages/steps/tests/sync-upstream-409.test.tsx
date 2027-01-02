import type { StepItem } from '../src/Steps'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Steps from '../src'

// react-component/steps#409
describe('item key', () => {
  const address: StepItem = { key: 0, title: 'Address', content: () => <input class="street" /> }
  const payment: StepItem = { key: 'pay', title: 'Payment', content: () => <input class="card" /> }

  // Content vnodes can't be reused between renders, so create them each time
  const resolve = (items: StepItem[]) => items.map(item => ({
    ...item,
    content: typeof item.content === 'function' ? (item.content as any)() : item.content,
  }))

  function mountSteps(initialProps: { items: StepItem[], [key: string]: any }) {
    return mount((props: any) => <Steps {...props} items={resolve(props.items)} />, {
      props: initialProps as any,
    })
  }

  const findStep = (wrapper: ReturnType<typeof mountSteps>, title: string) =>
    wrapper.findAll('.vc-steps-item').find(item => item.find('.vc-steps-item-title').text() === title)!

  it('keeps content with its key and reports the new position after a reorder', async () => {
    const onChange = vi.fn()
    const wrapper = mountSteps({ items: [address, payment], onChange })
    const street = wrapper.find<HTMLInputElement>('.street').element
    street.value = 'Main'

    await wrapper.setProps({ items: [payment, address] } as any)
    expect(wrapper.find('.street').element).toBe(street)
    expect(street.value).toBe('Main')
    expect(wrapper.find<HTMLInputElement>('.card').element.value).toBe('')
    await findStep(wrapper, 'Address').trigger('click')
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('keeps keyed content and updates the click index when the initial offset changes', async () => {
    const onChange = vi.fn()
    const wrapper = mountSteps({ items: [payment, address], onChange })
    const street = wrapper.find('.street').element

    await wrapper.setProps({ initial: 3, current: 3 } as any)
    expect(wrapper.find('.street').element).toBe(street)
    await findStep(wrapper, 'Address').trigger('click')
    expect(onChange).toHaveBeenCalledWith(4)
  })

  it('keeps keyed content separate from an unkeyed item at the same index', async () => {
    const { key: _key, ...unkeyed } = address
    const wrapper = mountSteps({ items: [unkeyed] })
    const original = wrapper.find('.street').element
    await wrapper.setProps({ items: [address] } as any)
    expect(wrapper.find('.street').element).not.toBe(original)
  })
})
