// @vitest-environment jsdom

import KeyCode from '@v-c/util/dist/KeyCode'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Slider from '../src'

const marks = { 0: '0', 20: '20', 100: '100' }

function setup(props: Record<string, any>) {
  const onChange = vi.fn()
  const wrapper = mount(Slider, { props: { marks, onChange, ...props } as any })
  vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    right: 100,
    bottom: 20,
    width: 100,
    height: 20,
  } as DOMRect)

  const click = (x: number) => wrapper.element.dispatchEvent(
    new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: x, clientY: 0 }),
  )
  const press = (keyCode: number) => wrapper.find('[role="slider"]').element.dispatchEvent(
    new KeyboardEvent('keydown', { bubbles: true, keyCode } as KeyboardEventInit),
  )
  return { wrapper, onChange, click, press }
}

describe('slider `step` is null', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('only stops at the marks', () => {
    const { onChange, click } = setup({ step: null })
    click(41)
    expect(onChange).toHaveBeenLastCalledWith(20)
    click(75)
    expect(onChange).toHaveBeenLastCalledWith(100)
  })

  it('moves to the next mark with the keyboard', () => {
    const { onChange, press } = setup({ step: null, defaultValue: 0 })
    press(KeyCode.RIGHT)
    expect(onChange).toHaveBeenLastCalledWith(20)
    press(KeyCode.RIGHT)
    expect(onChange).toHaveBeenLastCalledWith(100)
  })

  it('still uses 1 when `step` is undefined', () => {
    const { onChange, click } = setup({ step: undefined })
    click(41)
    expect(onChange).toHaveBeenLastCalledWith(41)
  })
})
