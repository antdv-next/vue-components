import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import InputNumber from '../src'

function wheel(input: HTMLInputElement, deltaY: number) {
  const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true })
  input.dispatchEvent(event)
  return event
}

// react-component/input-number#774
describe('input-number wheel', () => {
  it('lets a read-only input scroll without accumulating steps', async () => {
    const onChange = vi.fn()
    const wrapper = mount(InputNumber, {
      attachTo: document.body,
      props: { changeOnWheel: true, readOnly: false, onChange },
    })
    const input = wrapper.find('input')
    await input.trigger('focus')
    wheel(input.element, -50)

    await wrapper.setProps({ readOnly: true })
    expect(wheel(input.element, -100).defaultPrevented).toBe(false)
    expect(onChange).not.toHaveBeenCalled()

    await wrapper.setProps({ readOnly: false })
    expect(wheel(input.element, -50).defaultPrevented).toBe(true)
    expect(onChange).not.toHaveBeenCalled()
    wheel(input.element, -50)
    expect(onChange).toHaveBeenCalledWith(1)

    wrapper.unmount()
  })
})
