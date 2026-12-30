import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ColorPicker from '../src'

interface Contact { identifier: number, pageX: number, pageY: number }

function touchEvent(type: string, touches: Contact[], changedTouches: Contact[]) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'touches', { value: touches })
  Object.defineProperty(event, 'changedTouches', { value: changedTouches })
  return event
}

function mouseEvent(type: string, pageX: number, pageY: number) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'pageX', { value: pageX })
  Object.defineProperty(event, 'pageY', { value: pageY })
  return event
}

// react-component/color-picker#317
describe('color-picker drag ownership', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ x: 0, y: 100, width: 100, height: 100, left: 0, top: 100, right: 100, bottom: 200 }) as DOMRect,
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  function setup() {
    const onChange = vi.fn()
    const onChangeComplete = vi.fn()
    const wrapper = mount(
      () => <ColorPicker defaultValue="#163cff" onChange={onChange} onChangeComplete={onChangeComplete} />,
      { attachTo: document.body },
    )
    const select = wrapper.find('.vc-color-picker-select').element
    const saturation = () => onChange.mock.lastCall![0].toHsb().s
    return { wrapper, select, onChange, onChangeComplete, saturation }
  }

  it.each(['touchend', 'touchcancel'])('keeps the latest drag active after another contact dispatches %s', (stop) => {
    const { wrapper, select, onChange, onChangeComplete, saturation } = setup()
    const first = { identifier: 7, pageX: 10, pageY: 150 }
    const second = { identifier: 0, pageX: 65, pageY: 150 }

    select.dispatchEvent(touchEvent('touchstart', [first], [first]))
    select.dispatchEvent(touchEvent('touchstart', [first, second], [second]))
    expect(saturation()).toBeCloseTo(0.65)

    const next = { ...second, pageX: 70 }
    document.dispatchEvent(touchEvent('touchmove', [first, next], [first, next]))
    expect(saturation()).toBeCloseTo(0.7)

    onChange.mockClear()
    document.dispatchEvent(touchEvent('touchmove', [next, first], [first]))
    document.dispatchEvent(touchEvent(stop, [next], [first]))
    expect(onChange).not.toHaveBeenCalled()
    expect(onChangeComplete).not.toHaveBeenCalled()

    const moved = { ...second, pageX: 80 }
    document.dispatchEvent(touchEvent('touchmove', [moved], [moved]))
    document.dispatchEvent(touchEvent('touchend', [], [moved]))
    expect(onChangeComplete).toHaveBeenCalledTimes(1)
    expect(onChangeComplete.mock.calls[0][0].toHsb().s).toBeCloseTo(0.8)
    wrapper.unmount()
  })

  it.each(['touch', 'mouse'])('isolates an active %s drag from the other input', (kind) => {
    const { wrapper, select, onChange, onChangeComplete } = setup()
    const contact = (pageX: number) => ({ identifier: 1, pageX, pageY: 150 })
    const finish = (input: string) => {
      if (input === 'touch') {
        document.dispatchEvent(touchEvent('touchmove', [contact(80)], [contact(80)]))
        document.dispatchEvent(touchEvent('touchend', [], [contact(80)]))
      }
      else {
        document.dispatchEvent(mouseEvent('mousemove', 80, 150))
        document.dispatchEvent(mouseEvent('mouseup', 80, 150))
      }
    }

    select.dispatchEvent(kind === 'touch'
      ? touchEvent('touchstart', [contact(20)], [contact(20)])
      : mouseEvent('mousedown', 20, 150))
    onChange.mockClear()
    finish(kind === 'touch' ? 'mouse' : 'touch')
    expect(onChange).not.toHaveBeenCalled()
    expect(onChangeComplete).not.toHaveBeenCalled()

    finish(kind)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChangeComplete).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('ignores a touch start with no contact and leaves no listeners behind', () => {
    const { wrapper, select, onChange, onChangeComplete } = setup()
    const onError = vi.fn((event: ErrorEvent) => event.preventDefault())
    window.addEventListener('error', onError)
    select.dispatchEvent(touchEvent('touchstart', [], []))
    window.removeEventListener('error', onError)

    const contact = { identifier: 1, pageX: 40, pageY: 150 }
    const move = touchEvent('touchmove', [contact], [contact])
    document.dispatchEvent(move)
    document.dispatchEvent(touchEvent('touchend', [], [contact]))
    expect(onError).not.toHaveBeenCalled()
    expect(move.defaultPrevented).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
    expect(onChangeComplete).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
