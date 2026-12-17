import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import ColorPicker from '../src'

function touchEvent(type: string, pageX?: number, pageY?: number) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  if (pageX !== undefined) {
    Object.defineProperty(event, 'touches', { value: [{ pageX, pageY }] })
  }
  return event
}

function mouseEvent(type: string, pageX: number, pageY: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'pageX', { value: pageX })
  Object.defineProperty(event, 'pageY', { value: pageY })
  return event
}

// react-component/color-picker#312
describe('color-picker drag cancelled by disabled', () => {
  let rectSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    rectSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ x: 0, y: 100, width: 100, height: 100, left: 0, top: 100, right: 100, bottom: 200 }) as DOMRect,
    )
  })

  afterEach(() => {
    rectSpy.mockRestore()
    document.body.innerHTML = ''
  })

  it.each(['mouse', 'touch'])('stops an active %s drag when disabled', async (kind) => {
    const onChange = vi.fn()
    const onChangeComplete = vi.fn()
    const disabled = ref(false)
    const wrapper = mount(
      () => (
        <ColorPicker
          defaultValue="#163cff"
          disabled={disabled.value}
          onChange={onChange}
          onChangeComplete={onChangeComplete}
        />
      ),
      { attachTo: document.body },
    )
    const select = wrapper.find('.vc-color-picker-select').element
    const start = () => {
      select.dispatchEvent(kind === 'touch' ? touchEvent('touchstart', 10, 120) : mouseEvent('mousedown', 10, 120))
    }
    const end = () => document.dispatchEvent(kind === 'touch' ? touchEvent('touchend') : mouseEvent('mouseup', 0, 0))

    start()
    await nextTick()
    expect(onChange).toHaveBeenCalled()

    disabled.value = true
    await nextTick()
    onChange.mockClear()

    const move = kind === 'touch' ? touchEvent('touchmove', 75, 175) : mouseEvent('mousemove', 75, 175)
    document.dispatchEvent(move)
    end()
    await nextTick()
    expect(move.defaultPrevented).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
    expect(onChangeComplete).not.toHaveBeenCalled()

    disabled.value = false
    await nextTick()
    start()
    end()
    await nextTick()
    expect(onChange).toHaveBeenCalled()
    expect(onChangeComplete).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it.each(['disabled', 'touchcancel'])(
    'clears the pending color after %s before a new keyboard interaction',
    async (cancellation) => {
      const onChange = vi.fn()
      const onChangeComplete = vi.fn()
      const value = ref('#0000ff')
      const disabled = ref(false)
      const wrapper = mount(
        () => (
          <ColorPicker
            value={value.value}
            disabled={disabled.value}
            onChange={onChange}
            onChangeComplete={onChangeComplete}
          />
        ),
        { attachTo: document.body },
      )
      const select = wrapper.find('.vc-color-picker-select').element

      select.dispatchEvent(touchEvent('touchstart', 10, 150))
      document.dispatchEvent(touchEvent('touchmove', 10, 150))
      await nextTick()
      expect(onChange).toHaveBeenCalled()

      if (cancellation === 'disabled') {
        disabled.value = true
      }
      else {
        document.dispatchEvent(touchEvent('touchcancel'))
      }
      await nextTick()
      document.dispatchEvent(touchEvent('touchend'))
      await nextTick()
      expect(onChangeComplete).not.toHaveBeenCalled()

      disabled.value = false
      value.value = '#ff0000'
      await nextTick()
      onChange.mockClear()

      const saturation = document.querySelector<HTMLInputElement>('.vc-color-picker-select input')!
      saturation.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
      await nextTick()
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange.mock.calls[0]![0].toHsb().h).toBe(0)

      saturation.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
      await nextTick()
      expect(onChangeComplete).toHaveBeenCalledTimes(1)
      expect(onChangeComplete.mock.calls[0]![0].toHsb().h).toBe(0)
      wrapper.unmount()
    },
  )
})
