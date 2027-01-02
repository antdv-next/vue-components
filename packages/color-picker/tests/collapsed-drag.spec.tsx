import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import ColorPicker from '../src'

function rect(width: number, height: number) {
  return { x: 0, y: 0, left: 0, top: 0, right: width, bottom: height, width, height } as DOMRect
}

function mouse(target: EventTarget, type: string, pageX: number, pageY: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'pageX', { value: pageX })
  Object.defineProperty(event, 'pageY', { value: pageY })
  target.dispatchEvent(event)
}

function setup(name: string) {
  const onChange = vi.fn()
  const wrapper = mount(ColorPicker, { attachTo: document.body, props: { onChange } as any })
  const track = wrapper.find(`.vc-color-picker-${name}`).element
  const handle = track.querySelector('.vc-color-picker-handler')!.parentElement!
  return {
    wrapper,
    onChange,
    track,
    trackRect: vi.spyOn(track, 'getBoundingClientRect').mockReturnValue(rect(100, 100)),
    handleRect: vi.spyOn(handle, 'getBoundingClientRect').mockReturnValue(rect(12, 12)),
  }
}

// react-component/color-picker#319
describe('color-picker drag on a collapsed palette', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([
    [0, 100],
    [100, 0],
  ])('ignores a collapsed %i × %i palette during a drag', async (width, height) => {
    const { wrapper, onChange, track, trackRect } = setup('select')
    mouse(track, 'mousedown', 20, 30)
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(1)

    trackRect.mockReturnValue(rect(width, height))
    mouse(document, 'mousemove', 40, 50)
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(1)

    trackRect.mockReturnValue(rect(100, 100))
    mouse(document, 'mousemove', 60, 70)
    mouse(document, 'mouseup', 60, 70)
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('keeps sliders without a measurable height working', async () => {
    const { wrapper, onChange, track, trackRect } = setup('slider-hue')
    trackRect.mockReturnValue(rect(100, 0))
    mouse(track, 'mousedown', 50, 0)
    mouse(document, 'mouseup', 50, 0)
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].toHsb().h).toBe(180)
    wrapper.unmount()
  })

  it('ignores drags when the handle has no size', async () => {
    const { wrapper, onChange, track, handleRect } = setup('select')
    handleRect.mockReturnValue(rect(0, 0))
    mouse(track, 'mousedown', 20, 30)
    mouse(document, 'mousemove', 0, 9999)
    mouse(document, 'mouseup', 0, 9999)
    await nextTick()
    expect(onChange).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
