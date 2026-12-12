import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Slider from '../src'

function keyEvent(type: string, code: number) {
  const event = new KeyboardEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperties(event, { keyCode: { value: code }, which: { value: code } })
  return event
}

function genListeners() {
  return {
    onBeforeChange: vi.fn(),
    onChange: vi.fn(),
    onAfterChange: vi.fn(),
    onChangeComplete: vi.fn(),
  }
}

describe('slider events', () => {
  it('fires each listener once per key press', () => {
    const listeners = genListeners()
    const wrapper = mount(() => <Slider defaultValue={5} step={5} {...listeners} />)
    const handle = wrapper.find('[role=slider]').element

    handle.dispatchEvent(keyEvent('keydown', 39))
    handle.dispatchEvent(keyEvent('keyup', 39))

    expect(listeners.onBeforeChange.mock.calls).toEqual([[5]])
    expect(listeners.onChange.mock.calls).toEqual([[10]])
    expect(listeners.onAfterChange.mock.calls).toEqual([[10]])
    expect(listeners.onChangeComplete.mock.calls).toEqual([[10]])
  })

  it('fires each listener once when a mark is clicked', async () => {
    const listeners = genListeners()
    const wrapper = mount(() => <Slider defaultValue={5} marks={{ 50: 'half' }} {...listeners} />)

    await wrapper.find('.vc-slider-mark-text').trigger('click')

    expect(listeners.onBeforeChange.mock.calls).toEqual([[50]])
    expect(listeners.onChange.mock.calls).toEqual([[50]])
    expect(listeners.onAfterChange.mock.calls).toEqual([[50]])
    expect(listeners.onChangeComplete.mock.calls).toEqual([[50]])
  })
})
