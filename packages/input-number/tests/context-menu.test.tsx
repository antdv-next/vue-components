import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import InputNumber from '../src'

// react-component/input-number#778
describe('input-number context menu while stepping', () => {
  let wrapper: ReturnType<typeof mount>
  let onStep: ReturnType<typeof vi.fn>

  function setup(onContextmenu?: (event: MouseEvent) => void) {
    onStep = vi.fn()
    wrapper = mount(() => (
      <div onContextmenu={onContextmenu}>
        <InputNumber defaultValue={1} onStep={onStep} />
      </div>
    ), { attachTo: document.body })
    // Vue ignores events reaching handlers attached at the same (frozen) timestamp
    vi.advanceTimersByTime(1)
  }

  function fire(type: string, button = 0) {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button })
    wrapper.find('.vc-input-number-action-up').element.dispatchEvent(event)
    return event
  }

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    wrapper.unmount()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('stops even when Safari omits mouseup, then steps again on a new press', () => {
    setup()
    fire('mousedown')
    fire('mousedown', 2)
    expect(fire('contextmenu', 2).defaultPrevented).toBe(false)
    vi.advanceTimersByTime(1000)
    expect(onStep).toHaveBeenCalledTimes(1)

    fire('mousedown')
    vi.advanceTimersByTime(650)
    expect(onStep).toHaveBeenCalledTimes(3)
  })

  it('stops repeating when the menu opens during a long press', () => {
    setup()
    fire('mousedown')
    vi.advanceTimersByTime(1050)
    expect(onStep).toHaveBeenCalledTimes(4)

    fire('contextmenu', 2)
    vi.advanceTimersByTime(1000)
    expect(onStep).toHaveBeenCalledTimes(4)
  })

  it('keeps repeating when a parent prevents the menu', () => {
    setup(event => event.preventDefault())
    fire('mousedown')
    fire('mousedown', 2)
    expect(fire('contextmenu', 2).defaultPrevented).toBe(true)
    fire('mouseup', 2)
    vi.advanceTimersByTime(650)
    expect(onStep).toHaveBeenCalledTimes(2)
    fire('mouseup')
    vi.advanceTimersByTime(500)
    expect(onStep).toHaveBeenCalledTimes(2)
  })

  it('does not stop a fresh press after a menu', () => {
    setup()
    fire('mousedown')
    fire('contextmenu', 2)
    fire('mousedown')
    vi.advanceTimersByTime(650)
    expect(onStep).toHaveBeenCalledTimes(3)
  })
})
