import KeyCode from '@v-c/util/dist/KeyCode'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Slider from '../src'

const HANDLE = '[role="slider"]'

describe('slider editable range', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  function setup(props: Record<string, any> = {}) {
    const onChange = vi.fn()
    const onBeforeChange = vi.fn()
    const wrapper = mount(() => (
      <Slider
        range={{ editable: true, minCount: 1 }}
        defaultValue={[10, 50, 90]}
        onChange={onChange}
        onBeforeChange={onBeforeChange}
        {...props}
      />
    ), { attachTo: document.body })
    const handles = () => wrapper.findAll<HTMLElement>(HANDLE).map(handle => handle.element)
    const press = async (index: number, keyCode: number) => {
      handles()[index]!.focus()
      handles()[index]!.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, keyCode }))
      await nextTick()
    }
    const values = () => handles().map(handle => Number(handle.getAttribute('aria-valuenow')))
    return { wrapper, onChange, onBeforeChange, handles, press, values }
  }

  it.each([
    [0, KeyCode.DELETE, [50, 90], 0],
    [1, KeyCode.DELETE, [10, 90], 0],
    [2, KeyCode.BACKSPACE, [10, 50], 1],
  ])('removes the focused handle %i', async (index, keyCode, expected, focused) => {
    const { onChange, onBeforeChange, press, values, handles } = setup()
    await press(index, keyCode)
    expect(onBeforeChange.mock.calls).toEqual([[expected]])
    expect(onChange.mock.calls).toEqual([[expected]])
    expect(values()).toEqual(expected)
    expect(document.activeElement).toBe(handles()[focused])
  })

  it('keeps `minCount` handles', async () => {
    const { onChange, press, values } = setup()
    await press(2, KeyCode.DELETE)
    await press(1, KeyCode.DELETE)
    await press(0, KeyCode.DELETE)
    expect(values()).toEqual([10])
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['not editable', { range: true }],
    ['disabled', { disabled: true }],
    ['with a disabled handle', { disabled: [false, true, false] }],
    ['without keyboard support', { keyboard: false }],
  ])('removes nothing when %s', async (_, props) => {
    const { onChange, press, values } = setup(props)
    await press(1, KeyCode.DELETE)
    expect(onChange).not.toHaveBeenCalled()
    expect(values()).toEqual([10, 50, 90])
  })
})
