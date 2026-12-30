import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import InputNumber from '../src'

// react-component/input-number#776
describe('input-number shift before focus', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  function setup(props: Record<string, any> = {}) {
    const onStep = vi.fn()
    const wrapper = mount(InputNumber, {
      props: { defaultValue: 0, onStep, ...props },
      attachTo: document.body,
    })
    // Vue ignores events bubbling to handlers attached at the same (frozen) timestamp
    vi.advanceTimersByTime(1)
    return { wrapper, onStep }
  }

  it('uses Shift held before focus and follows modifier changes during a hold', async () => {
    const { wrapper, onStep } = setup()
    const input = wrapper.find('input')
    const up = wrapper.find('.vc-input-number-action-up')

    await up.trigger('mousedown', { button: 0, shiftKey: true })
    expect(onStep).toHaveBeenLastCalledWith(10, expect.objectContaining({ emitter: 'handler' }))

    await input.trigger('keyup', { key: 'Control', shiftKey: true })
    vi.advanceTimersByTime(600)
    expect(onStep).toHaveBeenLastCalledWith(20, expect.anything())

    await input.trigger('keyup', { key: 'Shift', shiftKey: false })
    vi.advanceTimersByTime(200)
    expect(onStep).toHaveBeenLastCalledWith(21, expect.anything())
    await up.trigger('mouseup')
    wrapper.unmount()
  })

  it('resets the modifier on a plain primary click', async () => {
    const { wrapper, onStep } = setup()
    const up = wrapper.find('.vc-input-number-action-up')

    await wrapper.find('.vc-input-number').trigger('mousedown', { button: 0, shiftKey: true })
    await up.trigger('mousedown', { button: 0 })
    await up.trigger('mouseup')
    expect(onStep).toHaveBeenLastCalledWith(1, expect.objectContaining({ offset: 1 }))
    wrapper.unmount()
  })

  it('ignores a disabled Shift click before programmatic focus and wheel input', async () => {
    const { wrapper, onStep } = setup({ disabled: true, changeOnWheel: true })

    await wrapper.find('.vc-input-number').trigger('mousedown', { button: 0, shiftKey: true })
    await wrapper.setProps({ disabled: false })

    const input = wrapper.find('input')
    input.element.focus()
    await nextTick()
    await input.trigger('wheel', { deltaY: -100 })
    expect(onStep).toHaveBeenCalledWith(1, expect.objectContaining({ emitter: 'wheel' }))
    wrapper.unmount()
  })
})
