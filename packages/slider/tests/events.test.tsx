import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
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

  // ref: react-component/slider#1124
  it('fires each listener once when a handle is deleted by keyboard', async () => {
    const listeners = genListeners()
    const wrapper = mount(() => (
      <Slider range={{ editable: true }} defaultValue={[0, 50, 100]} {...listeners} />
    ))
    const press = async (index: number, code: number) => {
      const handle = wrapper.findAll('[role=slider]')[index].element
      handle.dispatchEvent(keyEvent('keydown', code))
      handle.dispatchEvent(keyEvent('keyup', code))
      await nextTick()
    }

    // Removes the handle that received the key, not the first one
    await press(1, 46)
    await press(0, 8)
    await press(0, 46)

    const calls = [[[0, 100]], [[100]], [[]]]
    expect(listeners.onBeforeChange.mock.calls).toEqual(calls)
    expect(listeners.onChange.mock.calls).toEqual(calls)
    expect(listeners.onAfterChange.mock.calls).toEqual(calls)
    expect(listeners.onChangeComplete.mock.calls).toEqual(calls)
    expect(wrapper.findAll('[role=slider]')).toHaveLength(0)
  })

  it('fires nothing when minCount blocks the keyboard deletion', () => {
    const listeners = genListeners()
    const wrapper = mount(() => (
      <Slider range={{ editable: true, minCount: 1 }} defaultValue={[0]} {...listeners} />
    ))

    wrapper.find('[role=slider]').element.dispatchEvent(keyEvent('keydown', 46))

    expect(listeners.onChange).not.toHaveBeenCalled()
    expect(listeners.onChangeComplete).not.toHaveBeenCalled()
  })
})
