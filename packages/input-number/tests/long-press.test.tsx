import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import InputNumber from '../src'

describe('input-number long press', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  // react-component/input-number#770
  it.each([1, 2])('stops when onStep unmounts the input on step %i', (stopAt) => {
    const onStep = vi.fn()
    const wrapper = mount(InputNumber, {
      props: { defaultValue: 1, onStep },
      attachTo: document.body,
    })
    onStep.mockImplementation(() => {
      if (onStep.mock.calls.length === stopAt)
        wrapper.unmount()
    })
    // Vue ignores events reaching handlers attached at the same (frozen) timestamp
    vi.advanceTimersByTime(1)

    wrapper.find('.vc-input-number-action-up').element.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true, cancelable: true }),
    )
    vi.advanceTimersByTime(1600)
    expect(onStep).toHaveBeenCalledTimes(stopAt)
    // Vue drops emits of an unmounted component, so check the repeat timer itself
    expect(vi.getTimerCount()).toBe(0)
  })

  it('repeats while the button is held', async () => {
    const onStep = vi.fn()
    const wrapper = mount(InputNumber, {
      props: { defaultValue: 1, onStep },
      attachTo: document.body,
    })
    await wrapper.find('.vc-input-number-action-up').trigger('mousedown')
    expect(onStep).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(599)
    expect(onStep).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    expect(onStep).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(400)
    expect(onStep).toHaveBeenCalledTimes(4)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
