import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ColorPicker from '../src'

function pointerEvent(type: string, pageX: number, pageY: number) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  if (type.startsWith('touch')) {
    Object.defineProperty(event, 'touches', { value: [{ pageX, pageY }] })
  }
  else {
    Object.defineProperty(event, 'pageX', { value: pageX })
    Object.defineProperty(event, 'pageY', { value: pageY })
  }
  return event
}

// react-component/color-picker#313
describe('color-picker inside an iframe', () => {
  let frame: HTMLIFrameElement

  beforeEach(() => {
    frame = document.body.appendChild(document.createElement('iframe'))
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ x: 0, y: 100, width: 100, height: 100, left: 0, top: 100, right: 100, bottom: 200 }) as DOMRect,
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
    frame.remove()
  })

  it.each([
    ['mouse', 'mousedown', 'mousemove', 'mouseup'],
    ['touch', 'touchstart', 'touchmove', 'touchend'],
  ])('tracks %s drags in the owner document', (_, start, move, end) => {
    const doc = frame.contentDocument!
    const onChange = vi.fn()
    const onChangeComplete = vi.fn()
    const wrapper = mount(
      () => <ColorPicker onChange={onChange} onChangeComplete={onChangeComplete} />,
      { attachTo: doc.body.appendChild(doc.createElement('div')) },
    )

    wrapper.find('.vc-color-picker-select').element.dispatchEvent(pointerEvent(start, 10, 110))
    onChange.mockClear()
    document.body.dispatchEvent(pointerEvent(move, 30, 120))
    expect(onChange).not.toHaveBeenCalled()

    // The scroll offset must come from the iframe as well
    doc.documentElement.scrollLeft = 30
    doc.body.dispatchEvent(pointerEvent(move, 105, 120))
    doc.body.dispatchEvent(pointerEvent(end, 105, 120))

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].toHsb().s).toBeCloseTo(0.75)
    expect(onChangeComplete).toHaveBeenCalledTimes(1)

    doc.body.dispatchEvent(pointerEvent(move, 60, 120))
    expect(onChange).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('detaches from the owner document when unmounted during a drag', () => {
    const doc = frame.contentDocument!
    const wrapper = mount(
      () => <ColorPicker />,
      { attachTo: doc.body.appendChild(doc.createElement('div')) },
    )
    wrapper.find('.vc-color-picker-select').element.dispatchEvent(pointerEvent('mousedown', 10, 110))

    const dragging = pointerEvent('mousemove', 20, 110)
    doc.body.dispatchEvent(dragging)
    expect(dragging.defaultPrevented).toBe(true)

    wrapper.unmount()
    const outside = pointerEvent('mousemove', 30, 110)
    doc.body.dispatchEvent(outside)
    expect(outside.defaultPrevented).toBe(false)
  })
})
