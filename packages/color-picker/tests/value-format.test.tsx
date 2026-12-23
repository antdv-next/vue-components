import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import ColorPicker, { Color } from '../src'

function mouseEvent(type: string, pageX: number, pageY: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'pageX', { value: pageX })
  Object.defineProperty(event, 'pageY', { value: pageY })
  return event
}

/** Every element is 100 x 100, so a position is a percentage. */
function drag(el: Element, x: number, y: number) {
  el.dispatchEvent(mouseEvent('mousedown', x, y))
  document.dispatchEvent(mouseEvent('mouseup', x, y))
  return nextTick()
}

describe('color-picker valueFormat', () => {
  let rectSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    rectSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ x: 0, y: 0, width: 100, height: 100, left: 0, top: 0, right: 100, bottom: 100 }) as DOMRect,
    )
  })

  afterEach(() => {
    rectSpy.mockRestore()
  })

  function setup(props: Record<string, any>) {
    const onChange = vi.fn()
    const onUpdate = vi.fn()
    const onChangeComplete = vi.fn()
    const wrapper = mount(() => (
      <ColorPicker {...props} onChange={onChange} onUpdate:value={onUpdate} onChangeComplete={onChangeComplete} />
    ))
    return { wrapper, onChange, onUpdate, onChangeComplete }
  }

  it('emits Color object by default', async () => {
    const { wrapper, onUpdate } = setup({ defaultValue: 'hsb(120, 50%, 50%)' })
    await drag(wrapper.find('.vc-color-picker-select').element, 100, 0)

    const emittedValue = onUpdate.mock.calls[0]![0]
    expect(emittedValue).toBeInstanceOf(Color)
    expect(emittedValue.toHexString()).toBe('#00ff00')
  })

  it('emits formatted string when valueFormat is hex', async () => {
    const { wrapper, onChange, onUpdate } = setup({ defaultValue: 'hsba(120, 50%, 50%, 0.5)', valueFormat: 'hex' })
    await drag(wrapper.find('.vc-color-picker-select').element, 100, 0)

    expect(onChange.mock.calls[0]![0]).toBe('#00ff0080')
    expect(onUpdate.mock.calls[0]![0]).toBe('#00ff0080')
  })

  it('formats changeComplete from picker and slider', async () => {
    const { wrapper, onChangeComplete } = setup({ defaultValue: 'hsb(240, 50%, 50%)', valueFormat: 'rgb' })
    await drag(wrapper.find('.vc-color-picker-select').element, 100, 0)
    await drag(wrapper.find('.vc-color-picker-slider-hue').element, 50, 0)

    const [pickerComplete, sliderComplete] = onChangeComplete.mock.calls
    expect(pickerComplete).toEqual(['rgb(0,0,255)', undefined])
    expect(sliderComplete).toEqual(['rgb(0,255,255)', { type: 'hue', value: 180 }])
  })
})
