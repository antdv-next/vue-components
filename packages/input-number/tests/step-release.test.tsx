import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import InputNumber from '../src'

// react-component/input-number#773
describe('input-number step release', () => {
  let wrapper: ReturnType<typeof mount>
  let onStep: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()
    onStep = vi.fn()
    wrapper = mount(InputNumber, { props: { defaultValue: 1, onStep }, attachTo: document.body })
    // Vue ignores events reaching handlers attached at the same (frozen) timestamp
    vi.advanceTimersByTime(1)
  })

  afterEach(() => {
    wrapper.unmount()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  function fire(type: string, button = 0) {
    wrapper.find('.vc-input-number-action-up').element.dispatchEvent(
      new MouseEvent(type, { bubbles: type !== 'mouseleave', cancelable: true, button }),
    )
  }

  it.each([1, 2])('keeps a primary press active after releasing button %i', (button) => {
    fire('mousedown')
    fire('mousedown', button)
    fire('mouseup', button)
    vi.advanceTimersByTime(650)
    expect(onStep).toHaveBeenCalledTimes(2)
    fire('mouseup')
    vi.advanceTimersByTime(500)
    expect(onStep).toHaveBeenCalledTimes(2)
  })

  it('does not let a queued stop cancel the next press', () => {
    fire('mousedown')
    fire('mouseup')
    fire('mousedown')
    vi.advanceTimersByTime(650)
    expect(onStep).toHaveBeenCalledTimes(3)
    fire('mouseleave')
    vi.advanceTimersByTime(500)
    expect(onStep).toHaveBeenCalledTimes(3)
  })

  it('does not carry an early release across leaving the button', () => {
    fire('mouseup')
    fire('mousedown')
    fire('mouseleave')
    fire('mousedown')
    vi.advanceTimersByTime(650)
    expect(onStep).toHaveBeenCalledTimes(3)
  })

  it('expires an unmatched release before a later hold', () => {
    fire('mouseup')
    vi.advanceTimersByTime(32)
    expect(onStep).not.toHaveBeenCalled()
    fire('mousedown')
    vi.advanceTimersByTime(650)
    expect(onStep).toHaveBeenCalledTimes(2)
  })

  it.each([1, 2])('steps once when %i releases arrive before the press', (releases) => {
    for (let i = 0; i < releases; i += 1)
      fire('mouseup')
    fire('mousedown')
    vi.advanceTimersByTime(800)
    expect(onStep).toHaveBeenCalledTimes(1)
  })

  it('consumes both early releases when two reordered clicks share a frame', () => {
    fire('mouseup')
    fire('mousedown')
    fire('mouseup')
    fire('mousedown')
    vi.advanceTimersByTime(950)
    expect(onStep).toHaveBeenCalledTimes(2)

    fire('mousedown')
    vi.advanceTimersByTime(650)
    expect(onStep).toHaveBeenCalledTimes(4)
  })

  it('keeps the second release when two clicks share one frame', () => {
    fire('mousedown')
    fire('mouseup')
    fire('mouseup')
    fire('mousedown')
    vi.advanceTimersByTime(1000)
    expect(onStep).toHaveBeenCalledTimes(2)
  })

  it('leaves no timer behind after unmount', () => {
    fire('mouseup')
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
