// @vitest-environment jsdom

import type { VueWrapper } from '@vue/test-utils'
import KeyCode from '@v-c/util/dist/KeyCode'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Slider from '../src'

const HANDLE = '[role="slider"]'
const MAX_ABS_CALLS = 100_000

let wrapper: VueWrapper
// A listener instead of `emitted()`, which does not know about Vapor components
const onChange = vi.fn()
let absCalls = 0
let min = 0

function mountSlider(props: Record<string, any>) {
  wrapper = mount(Slider, { props: { range: true, onChange, ...props } as any })
  min = props.min
  // One pixel per unit, the left edge is `min`
  const width = props.max - props.min
  vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: 20,
    width,
    height: 20,
    toJSON: () => ({}),
  } as DOMRect)
}

function mouse(target: EventTarget, type: string, x: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: 0 })
  Object.defineProperty(event, 'pageX', { value: x })
  Object.defineProperty(event, 'pageY', { value: 0 })
  target.dispatchEvent(event)
}

function clickTrack(value: number) {
  mouse(wrapper.element, 'mousedown', value - min)
  mouse(document, 'mouseup', 0)
}

function press(index: number, keyCode: number) {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, keyCode })
  wrapper.findAll(HANDLE)[index]!.element.dispatchEvent(event)
}

function handleValues() {
  return wrapper.findAll(HANDLE).map(handle => Number(handle.attributes('aria-valuenow')))
}

function lastChange() {
  return onChange.mock.calls.at(-1)?.[0]
}

describe('slider pushable with marks outside of the range', () => {
  beforeEach(() => {
    // The test runner can't interrupt an endless loop, so turn it into an error:
    // every step compares its candidates with `Math.abs`.
    const abs = Math.abs
    absCalls = 0
    vi.spyOn(Math, 'abs').mockImplementation((value) => {
      absCalls += 1
      if (absCalls > MAX_ABS_CALLS) {
        throw new Error('endless loop')
      }
      return abs(value)
    })
  })

  afterEach(() => {
    onChange.mockClear()
    vi.restoreAllMocks()
    wrapper?.unmount()
    // An error inside an event listener doesn't fail the test
    expect(absCalls).toBeLessThan(MAX_ABS_CALLS)
  })

  const marks = { 0: '0', 20: '20', 55: '55', 100: '100' }

  it('stops at `min` when clicking the track', () => {
    mountSlider({ min: 6, max: 128, step: 10, pushable: 10, marks, defaultValue: [6, 6] })
    // Moves the second handle, which leaves no room for the first one
    clickTrack(6)
    expect(lastChange()).toEqual([6, 16])
  })

  it('stops at `min` when using the keyboard', async () => {
    mountSlider({ min: 6, max: 128, step: 10, pushable: 20, marks, defaultValue: [6, 26] })
    press(1, KeyCode.LEFT)
    await nextTick()
    expect(handleValues()).toEqual([6, 26])
    press(1, KeyCode.HOME)
    await nextTick()
    expect(handleValues()).toEqual([6, 26])
  })

  it('stops at `max` when dragging', () => {
    mountSlider({
      min: 0,
      max: 100,
      step: 10,
      pushable: 30,
      marks: { 55: '55', 115: '115' },
      defaultValue: [20, 50],
    })
    const handle = wrapper.findAll(HANDLE)[0]!.element
    mouse(handle, 'mousedown', 20)
    mouse(document, 'mousemove', 90)
    mouse(document, 'mouseup', 90)
    expect(lastChange()).toEqual([70, 100])
  })

  it('stops while `min` is larger than `max`', async () => {
    mountSlider({ min: 0, max: 100, step: 10, pushable: 10, defaultValue: [20, 50] })
    await wrapper.setProps({ min: 100, max: 0 } as any)
    press(0, KeyCode.RIGHT)
    await nextTick()
    expect(handleValues()).toHaveLength(2)
  })
})
