import { mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Picker, { RangePicker } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

const MASK_FORMAT = { format: 'YYYY-MM-DD', type: 'mask' as const }

let wrapper: ReturnType<typeof mount> | undefined

async function flush() {
  for (let i = 0; i < 4; i += 1) {
    await nextTick()
  }
}

function mountPicker(component: any, props: Record<string, any>) {
  wrapper = mount(component, {
    attachTo: document.body,
    props: {
      generateConfig,
      locale: enUS,
      ...props,
    },
  })
  return wrapper.findAll('input').map(input => input.element as HTMLInputElement)
}

function keyDown(element: HTMLElement, key: string) {
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
})

// Vue merges duplicated `onXxx` listeners in JSX while React overrides them,
// so each native event must reach the user callback only once.
// Vue 的 JSX 会合并重复的 `onXxx` 监听，而 React 是覆盖；
// 因此要保证一次原生事件只触发一次用户回调。
describe('picker input events', () => {
  describe.each([
    ['default format', {}],
    ['mask format', { format: MASK_FORMAT }],
  ])('%s', (_, formatProps) => {
    it('picker triggers onFocus and onBlur once', async () => {
      const onFocus = vi.fn()
      const onBlur = vi.fn()
      const [input] = mountPicker(Picker, { ...formatProps, onFocus, onBlur })

      input!.focus()
      await flush()
      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onBlur).not.toHaveBeenCalled()

      input!.blur()
      await flush()
      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledTimes(1)
    })

    it.each([
      [0, 'start'],
      [1, 'end'],
    ])('range picker triggers onFocus and onBlur once on field %i', async (index, range) => {
      const onFocus = vi.fn()
      const onBlur = vi.fn()
      const input = mountPicker(RangePicker, { ...formatProps, onFocus, onBlur })[index]!

      input.focus()
      await flush()
      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onFocus).toHaveBeenCalledWith(expect.any(FocusEvent), { range })
      expect(onBlur).not.toHaveBeenCalled()

      input.blur()
      await flush()
      expect(onFocus).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledTimes(1)
      expect(onBlur).toHaveBeenCalledWith(expect.any(FocusEvent), { range })
    })

    it.each([
      ['picker', Picker],
      ['range picker', RangePicker],
    ])('%s triggers onKeyDown once', async (_name, component) => {
      const onKeyDown = vi.fn()
      const [input] = mountPicker(component, { ...formatProps, onKeyDown })

      input!.focus()
      await flush()
      keyDown(input!, 'ArrowRight')
      await flush()

      expect(onKeyDown).toHaveBeenCalledTimes(1)
    })
  })

  it('mask format keeps shared and mask key behavior', async () => {
    const onChange = vi.fn()
    const [input] = mountPicker(Picker, {
      format: MASK_FORMAT,
      defaultValue: dayjs('2024-05-20'),
      onChange,
    })

    input!.focus()
    await flush()
    // Mask: increase the year cell
    keyDown(input!, 'ArrowUp')
    await flush()
    expect(input!.value).toBe('2025-05-20')

    // Shared: submit the typed value
    keyDown(input!, 'Enter')
    await flush()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]![1]).toBe('2025-05-20')
  })
})
