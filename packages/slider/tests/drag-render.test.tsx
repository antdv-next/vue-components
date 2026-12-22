// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref } from 'vue'
import Slider from '../src'

const HANDLE_SELECTOR = '[role="slider"]'

let updated = 0

function mountSlider(render: () => any) {
  const wrapper = mount({ render }, {
    attachTo: document.body,
    global: {
      mixins: [{
        updated() {
          updated += 1
        },
      }],
    },
  })
  vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue({ width: 100, height: 10 } as DOMRect)
  return wrapper
}

function createMouseEvent(type: string, pageX: number, pageY = 0) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'pageX', { value: pageX })
  Object.defineProperty(event, 'pageY', { value: pageY })
  return event
}

async function move(pageX: number, pageY?: number) {
  document.dispatchEvent(createMouseEvent('mousemove', pageX, pageY))
  await nextTick()
}

async function countUpdates(action: () => Promise<void>) {
  updated = 0
  await action()
  return updated
}

function getValues() {
  return Array.from(document.querySelectorAll(HANDLE_SELECTOR), el => Number(el.getAttribute('aria-valuenow')))
}

describe('slider updates while dragging', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it.each([
    ['single', () => ({ defaultValue: 20 }), [30]],
    ['range', () => ({ defaultValue: [20, 80], range: true }), [30, 80]],
  ])('does not update while a %s slider stays inside one step', async (_, getProps, expected) => {
    const onChange = vi.fn()
    const props = getProps()
    const wrapper = mountSlider(() => (
      <Slider {...props as any} step={10} marks={{ 0: '0', 50: '50', 100: '100' }} onChange={onChange} />
    ))
    wrapper.find(HANDLE_SELECTOR).element.dispatchEvent(createMouseEvent('mousedown', 20))
    await nextTick()

    await move(30)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(getValues()).toEqual(expected)

    const count = await countUpdates(async () => {
      for (const pageX of [31, 32, 33, 32, 31]) {
        await move(pageX)
      }
    })
    expect(count).toBe(0)
    expect(onChange).toHaveBeenCalledTimes(1)

    await move(41)
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(getValues()[0]).toBe(40)

    document.dispatchEvent(createMouseEvent('mouseup', 41))
    await nextTick()
    wrapper.unmount()
  })

  it('shows a value the parent resets during the drag, then follows the drag again', async () => {
    const value = ref(20)
    const wrapper = mountSlider(() => (
      <Slider value={value.value} step={10} onChange={(next: any) => { value.value = next }} />
    ))
    wrapper.find(HANDLE_SELECTOR).element.dispatchEvent(createMouseEvent('mousedown', 20))
    await nextTick()
    await move(40)
    expect(getValues()).toEqual([40])

    value.value = 70
    await nextTick()
    expect(getValues()).toEqual([70])

    await move(41)
    expect(value.value).toBe(40)
    expect(getValues()).toEqual([40])
    wrapper.unmount()
  })

  it('keeps following in-place changes of a controlled array', async () => {
    const state = reactive({ value: [20, 80] })
    const onChangeComplete = vi.fn()
    const wrapper = mountSlider(() => (
      <Slider
        range
        value={state.value}
        step={10}
        onChange={(next: any) => { state.value = next }}
        onChangeComplete={onChangeComplete}
      />
    ))
    wrapper.find(HANDLE_SELECTOR).element.dispatchEvent(createMouseEvent('mousedown', 20))
    await nextTick()
    await move(30)
    document.dispatchEvent(createMouseEvent('mouseup', 30))
    await nextTick()
    expect(onChangeComplete).toHaveBeenCalledTimes(1)
    expect(onChangeComplete).toHaveBeenCalledWith([30, 80])
    expect(getValues()).toEqual([30, 80])

    state.value[0] = 50
    await nextTick()
    expect(getValues()).toEqual([50, 80])
    wrapper.unmount()
  })

  it.each(['defaultValue', 'removed value'])('no longer follows in-place changes of the %s after a drag inside one step', async (source) => {
    const list = reactive([20, 80])
    const controlled = ref(source !== 'defaultValue')
    const wrapper = mountSlider(() => (
      <Slider
        range
        defaultValue={source === 'defaultValue' ? list : undefined}
        value={controlled.value ? list : undefined}
        step={10}
      />
    ))
    controlled.value = false
    await nextTick()
    wrapper.find(HANDLE_SELECTOR).element.dispatchEvent(createMouseEvent('mousedown', 20))
    await nextTick()
    await move(21)
    document.dispatchEvent(createMouseEvent('mouseup', 21))
    await nextTick()

    list[0] = 50
    await nextTick()
    expect(getValues()).toEqual([20, 80])
    wrapper.unmount()
  })

  it('still marks a handle dragged out for removal when its value does not change', async () => {
    const onChange = vi.fn()
    const wrapper = mountSlider(() => (
      <Slider range={{ editable: true }} defaultValue={[20, 80]} step={10} onChange={onChange} />
    ))
    wrapper.find(HANDLE_SELECTOR).element.dispatchEvent(createMouseEvent('mousedown', 20))
    await nextTick()
    await move(21)
    expect(onChange).not.toHaveBeenCalled()

    await move(21, 200)
    expect(onChange).toHaveBeenLastCalledWith([80])
    expect(document.querySelector('.vc-slider-handle-dragging-delete')).toBeTruthy()

    await move(21)
    expect(onChange).toHaveBeenLastCalledWith([20, 80])
    expect(document.querySelector('.vc-slider-handle-dragging-delete')).toBeNull()
    document.dispatchEvent(createMouseEvent('mouseup', 21))
    await nextTick()
    expect(getValues()).toEqual([20, 80])
    wrapper.unmount()
  })
})
