import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import InputNumber from '../src'

// react-component/input-number#772
describe('input-number mouse button', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it.each([1, 2])('ignores mouse button %i on both step controls', (button) => {
    const onChange = vi.fn()
    const onStep = vi.fn()
    const onMouseDown = vi.fn()
    const wrapper = mount(InputNumber, {
      props: { defaultValue: 10, onChange, onStep, onMouseDown },
      attachTo: document.body,
    })
    // Vue ignores events bubbling to handlers attached at the same (frozen) timestamp
    vi.advanceTimersByTime(1)
    for (const action of ['up', 'down']) {
      const control = wrapper.find(`.vc-input-number-action-${action}`).element
      const allowed = control.dispatchEvent(
        new MouseEvent('mousedown', { button, bubbles: true, cancelable: true }),
      )
      expect(allowed).toBe(true)
      expect(document.activeElement).not.toBe(wrapper.find('input').element)
      // Hold past the 600ms delay before the first repeat.
      vi.advanceTimersByTime(700)
      control.dispatchEvent(new MouseEvent('mouseup', { button, bubbles: true }))
    }
    expect(onMouseDown).toHaveBeenCalledTimes(2)
    expect(onStep).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
