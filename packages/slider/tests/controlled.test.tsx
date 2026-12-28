// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Slider from '../src'

const HANDLE_SELECTOR = '[role="slider"]'

function getValues(wrapper: any) {
  return wrapper.findAll(HANDLE_SELECTOR).map((handle: any) => Number(handle.attributes('aria-valuenow')))
}

describe('slider with a bound value', () => {
  it.each([
    ['single', 10, false, [10], 9],
    ['range', [10, 20], true, [10, 20], [9, 20]],
  ])('keeps the value when the change is not handled: %s', async (_, value, range, shown, next) => {
    const onChange = vi.fn()
    const wrapper = mount(() => <Slider value={value as any} range={range as boolean} onChange={onChange} />)
    for (let i = 1; i <= 2; i += 1) {
      await wrapper.find(HANDLE_SELECTOR).trigger('keydown', { keyCode: 37 })
      await nextTick()
      expect(getValues(wrapper)).toEqual(shown)
      expect(onChange).toHaveBeenCalledTimes(i)
      expect(onChange).toHaveBeenLastCalledWith(next)
    }
    wrapper.unmount()
  })

  it('follows the bound value', async () => {
    const value = ref(10)
    const wrapper = mount(() => <Slider value={value.value} onChange={(next: any) => value.value = next} />)
    await wrapper.find(HANDLE_SELECTOR).trigger('keydown', { keyCode: 37 })
    await nextTick()
    expect(value.value).toBe(9)
    expect(getValues(wrapper)).toEqual([9])
    wrapper.unmount()
  })

  it.each([
    ['single', 10, false, 9],
    ['range', [10, 20], true, [9, 20]],
  ])('works with v-model:value: %s', async (_, initial, range, next) => {
    const value = ref<any>(initial)
    const onChange = vi.fn()
    const onChangeComplete = vi.fn()
    const wrapper = mount(() => (
      <Slider v-model:value={value.value} range={range} onChange={onChange} onChangeComplete={onChangeComplete} />
    ))
    const handle = wrapper.find(HANDLE_SELECTOR)
    await handle.trigger('keydown', { keyCode: 37 })
    await handle.trigger('keyup', { keyCode: 37 })
    expect(value.value).toEqual(next)
    expect(getValues(wrapper)).toEqual([next].flat())
    expect(onChange.mock.calls).toEqual([[next]])
    expect(onChangeComplete.mock.calls).toEqual([[next]])
    wrapper.unmount()
  })

  it('keeps the last bound value, not an unhandled change, when the value is removed', async () => {
    const value = ref<number | undefined>(10)
    const wrapper = mount(() => <Slider value={value.value} />)
    await wrapper.find(HANDLE_SELECTOR).trigger('keydown', { keyCode: 37 })
    expect(getValues(wrapper)).toEqual([10])
    value.value = undefined
    await nextTick()
    expect(getValues(wrapper)).toEqual([10])
    wrapper.unmount()
  })

  it.each([
    ['handled', true, [30, 41, 57, 58], [30, 41, 57, 58]],
    ['not handled', false, [20, 20, 20, 20], [30, 41, 57, 58]],
  ])('dragging when the change is %s', async (_, handled, shown, changes) => {
    const value = ref(20)
    const onChange = vi.fn((next: any) => {
      if (handled) {
        value.value = next
      }
    })
    const onChangeComplete = vi.fn()
    const wrapper = mount(
      () => <Slider value={value.value} onChange={onChange} onChangeComplete={onChangeComplete} />,
      { attachTo: document.body },
    )
    vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue({ width: 100, height: 10 } as DOMRect)
    const fire = async (target: EventTarget, type: string, pageX: number) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, { pageX: { value: pageX }, pageY: { value: 0 } })
      target.dispatchEvent(event)
      await nextTick()
    }

    await fire(wrapper.find(HANDLE_SELECTOR).element, 'mousedown', 20)
    const values: number[] = []
    for (const pageX of [30, 41, 57, 58]) {
      await fire(document, 'mousemove', pageX)
      values.push(...getValues(wrapper))
    }
    await fire(document, 'mouseup', 58)

    expect(values).toEqual(shown)
    expect(onChange.mock.calls.map(([next]) => next)).toEqual(changes)
    expect(onChangeComplete.mock.calls).toEqual([[shown[3]]])
    expect(getValues(wrapper)).toEqual([shown[3]])
    wrapper.unmount()
  })
})
