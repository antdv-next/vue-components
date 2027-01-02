import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import ColorPicker from '../src'

function rect(x: number, y: number, width: number, height: number) {
  return { x, y, left: x, top: y, right: x + width, bottom: y + height, width, height } as DOMRect
}

function mouse(target: EventTarget, type: string, pageX: number, pageY: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'pageX', { value: pageX })
  Object.defineProperty(event, 'pageY', { value: pageY })
  target.dispatchEvent(event)
}

function setup(name: string, width: number, height: number) {
  const onChange = vi.fn()
  const onChangeComplete = vi.fn()
  const wrapper = mount(ColorPicker, {
    attachTo: document.body,
    props: { defaultValue: '#ff0000', onChange, onChangeComplete } as any,
  })
  const track = wrapper.find(`.vc-color-picker-${name}`).element
  const handle = track.querySelector('.vc-color-picker-handler')!.parentElement!
  vi.spyOn(track, 'getBoundingClientRect').mockReturnValue(rect(10, 20, 200, 100))
  vi.spyOn(handle, 'getBoundingClientRect').mockReturnValue(rect(0, 0, width, height))
  return { wrapper, track, onChange, onChangeComplete }
}

// react-component/color-picker#320
describe('color-picker drag under non-uniform CSS scaling', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([
    ['select', { s: 0.25, b: 0.75 }],
    ['slider-hue', { h: 90 }],
    ['slider-alpha', { a: 0.25 }],
  ] as const)('drags %s with a non-uniformly scaled handle', async (name, expected) => {
    const { wrapper, track, onChange, onChangeComplete } = setup(name, 12, 20)
    mouse(track, 'mousedown', 110, 70)
    await nextTick()
    mouse(document, 'mousemove', 60, 45)
    await nextTick()
    mouse(document, 'mouseup', 60, 45)
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChangeComplete).toHaveBeenCalledTimes(1)
    expect(onChangeComplete.mock.calls[0][0].toHsb()).toMatchObject(expected)
    wrapper.unmount()
  })

  it.each([
    [0, 12],
    [12, 0],
  ])('ignores a %d by %d handle', async (width, height) => {
    const { wrapper, track, onChange } = setup('select', width, height)
    mouse(track, 'mousedown', 60, 45)
    mouse(document, 'mouseup', 60, 45)
    await nextTick()
    expect(onChange).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
