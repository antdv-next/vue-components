import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Steps from '../src'

// react-component/steps#408
describe('holding a key on a step', () => {
  it.each(['Enter', ' '])('activates the step only once while holding "%s"', (key) => {
    const onChange = vi.fn()
    const onClick = vi.fn()
    const wrapper = mount(
      <Steps current={0} onChange={onChange} items={[{ title: 'A' }, { title: 'B', onClick }]} />,
      { attachTo: document.body },
    )
    const step = wrapper.findAll('[role="button"]')[1].element
    const keydown = (repeat: boolean) => {
      const event = new KeyboardEvent('keydown', { key, repeat, bubbles: true, cancelable: true })
      step.dispatchEvent(event)
      return event
    }

    keydown(false)
    const repeated = keydown(true)

    // Still prevented, otherwise holding Space scrolls the page
    expect(repeated.defaultPrevented).toBe(true)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledTimes(1)

    keydown(false)
    expect(onChange).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })
})
