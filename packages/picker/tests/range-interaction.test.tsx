import { mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { RangePicker } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

async function flush() {
  for (let i = 0; i < 4; i += 1) {
    await nextTick()
  }
  await new Promise(resolve => setTimeout(resolve))
}

function mountRange(props: Record<string, any> = {}) {
  return mount(RangePicker as any, {
    attachTo: document.body,
    props: {
      generateConfig,
      locale: enUS,
      ...props,
    },
  })
}

function inputs(wrapper: ReturnType<typeof mountRange>) {
  return wrapper.findAll('input')
}

/**
 * Integration coverage for the centralized interaction flow. The state machine
 * itself is unit-tested in `useRangeValueChange.test.ts`; these cases check the
 * RangePicker wiring around it.
 */
describe('rangePicker interaction flow', () => {
  it('opens on field focus and reports the focused range', async () => {
    const onFocus = vi.fn()
    const wrapper = mountRange({ onFocus })
    await flush()

    await inputs(wrapper)[0].trigger('focus')
    await flush()

    expect(onFocus).toHaveBeenCalled()
    expect(onFocus.mock.calls[0][1]).toEqual({ range: 'start' })

    wrapper.unmount()
  })

  it('reports the end range when the second field is focused', async () => {
    const onFocus = vi.fn()
    const wrapper = mountRange({ onFocus })
    await flush()

    await inputs(wrapper)[1].trigger('focus')
    await flush()

    expect(onFocus.mock.calls.at(-1)?.[1]).toEqual({ range: 'end' })

    wrapper.unmount()
  })

  it('does not emit onChange until both fields are filled', async () => {
    const onChange = vi.fn()
    const wrapper = mountRange({ onChange })
    await flush()

    const [startInput] = inputs(wrapper)
    await startInput.trigger('focus')
    await startInput.setValue('2026-02-01')
    await startInput.trigger('keydown', { key: 'Enter' })
    await flush()

    // Only the start field is committed so far — a range change would be
    // reporting a half-finished value.
    expect(onChange).not.toHaveBeenCalled()

    wrapper.unmount()
  })

  it('emits onChange once both fields are submitted', async () => {
    const onChange = vi.fn()
    const wrapper = mountRange({ onChange })
    await flush()

    const [startInput, endInput] = inputs(wrapper)

    await startInput.trigger('focus')
    await startInput.setValue('2026-02-01')
    await startInput.trigger('keydown', { key: 'Enter' })
    await flush()

    await endInput.trigger('focus')
    await endInput.setValue('2026-02-05')
    await endInput.trigger('keydown', { key: 'Enter' })
    await flush()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2026-02-01', '2026-02-05'])

    wrapper.unmount()
  })

  it('restores the committed value when Escape aborts the interaction', async () => {
    const onChange = vi.fn()
    const wrapper = mountRange({
      value: [dayjs('2026-02-01'), dayjs('2026-02-05')],
      onChange,
    })
    await flush()

    const [startInput] = inputs(wrapper)
    await startInput.trigger('focus')
    await startInput.setValue('2026-03-09')
    await flush()

    await startInput.trigger('keydown', { key: 'Escape' })
    await flush()

    expect(onChange).not.toHaveBeenCalled()
    expect((startInput.element as HTMLInputElement).value).toBe('2026-02-01')

    wrapper.unmount()
  })

  it('clears both fields through the clear button', async () => {
    const onChange = vi.fn()
    const wrapper = mountRange({
      value: [dayjs('2026-02-01'), dayjs('2026-02-05')],
      allowClear: { clearIcon: 'x' },
      onChange,
    })
    await flush()

    const clearBtn = wrapper.find('.vc-picker-clear')
    expect(clearBtn.exists()).toBe(true)

    await clearBtn.trigger('mousedown')
    await clearBtn.trigger('click')
    await flush()

    expect(onChange).toHaveBeenCalled()
    expect(onChange.mock.calls.at(-1)?.[0]).toBe(null)

    wrapper.unmount()
  })
})

/**
 * Focusing a field with the keyboard or `focus()` does not open the popup, so no popup close
 * ends the interaction when the focus leaves the Picker.
 */
describe('rangePicker focus without opening the popup', () => {
  const range = [dayjs('2026-02-01'), dayjs('2026-02-05')]

  function mountWithOutside(props: Record<string, any> = {}) {
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    const wrapper = mountRange(props)
    return {
      wrapper,
      fields: inputs(wrapper).map(input => input.element as HTMLInputElement),
      leave: async () => {
        outside.focus()
        await flush()
      },
      unmount: () => {
        wrapper.unmount()
        outside.remove()
      },
    }
  }

  it.each([
    ['empty', {}],
    ['needConfirm', { needConfirm: true }],
    ['needConfirm with value', { needConfirm: true, value: range }],
    ['allowEmpty', { allowEmpty: [true, true] }],
    ['with value', { value: range }],
  ])('can focus the other field after leaving: %s', async (_, props) => {
    for (const [first, second] of [[0, 1], [1, 0]]) {
      const { wrapper, fields, leave, unmount } = mountWithOutside(props)
      await flush()

      ;(wrapper.vm as any).focus({ index: first })
      await flush()
      expect(document.activeElement).toBe(fields[first])

      await leave()

      ;(wrapper.vm as any).focus({ index: second })
      await flush()
      expect(document.activeElement).toBe(fields[second])

      unmount()
    }
  })

  it('accepts the date typed into the other field', async () => {
    const onCalendarChange = vi.fn()
    const { wrapper, fields, leave, unmount } = mountWithOutside({ onCalendarChange })
    await flush()

    fields[0].focus()
    await flush()
    await leave()

    fields[1].focus()
    await flush()
    await inputs(wrapper)[1].setValue('2026-02-05')
    await flush()

    expect(document.activeElement).toBe(fields[1])
    expect(onCalendarChange).toHaveBeenCalledTimes(1)
    expect(onCalendarChange.mock.calls[0][1]).toEqual(['', '2026-02-05'])

    unmount()
  })

  it.each([
    ['plain', {}],
    ['needConfirm', { needConfirm: true }],
  ])('commits the end date after switching windows: %s', async (_, props) => {
    const onChange = vi.fn()
    const { wrapper, fields, leave, unmount } = mountWithOutside({ ...props, defaultValue: range, onChange })
    await flush()
    const [startInput, endInput] = inputs(wrapper)

    fields[0].focus()
    await startInput.trigger('keydown', { key: 'Tab' })
    fields[1].focus()
    await flush()

    // The input stays the active element while the window is inactive
    fields[1].dispatchEvent(new FocusEvent('blur'))
    await flush()
    fields[1].dispatchEvent(new FocusEvent('focus'))
    await flush()

    await endInput.setValue('2026-02-20')
    await endInput.trigger('keydown', { key: 'Tab' })
    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2026-02-01', '2026-02-20'])

    unmount()
  })
})

/**
 * Leaving a field that was not edited must not lock the interaction to it. The lock only moves
 * the focus on the next update, so it split what is typed into the other field: the first
 * character stayed there and the rest went to the locked field.
 */
describe('rangePicker switch fields without editing', () => {
  const range = [dayjs('2026-02-01'), dayjs('2026-02-05')]

  let unmount: VoidFunction | undefined

  // Also when a case fails, or its popup is found by the next one
  afterEach(() => {
    unmount?.()
    unmount = undefined
  })

  async function setup(props: Record<string, any> = {}) {
    const onChange = vi.fn()
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    const wrapper = mountRange({ onChange, ...props })
    await flush()

    unmount = () => {
      wrapper.unmount()
      outside.remove()
    }

    const fields = inputs(wrapper).map(input => input.element as HTMLInputElement)

    return {
      onChange,
      fields,
      focus: async (index: number) => {
        fields[index].focus()
        await flush()
      },
      /** Press Tab (the default action is to focus `target`) */
      tab: async (target: HTMLElement) => {
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
        target.focus()
        await flush()
      },
      click: async (index: number) => {
        fields[index].dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
        fields[index].focus()
        await flush()
        fields[index].dispatchEvent(new MouseEvent('click', { bubbles: true }))
        await flush()
      },
      /** Type into whatever is focused, one character at a time */
      type: async (text: string) => {
        for (const char of text) {
          const input = document.activeElement as HTMLInputElement
          input.value += char
          input.dispatchEvent(new Event('input', { bubbles: true }))
          await flush()
        }
      },
      pick: async (date: string) => {
        document.querySelector<HTMLElement>(`td[title="${date}"]`)!.click()
        await flush()
      },
      confirm: async () => {
        document.querySelector<HTMLElement>('button.vc-picker-ok')!.click()
        await flush()
      },
      outside,
      values: () => fields.map(field => field.value),
    }
  }

  const cases: [string, Record<string, any>, string][] = [
    ['plain', {}, '2026-02-20'],
    ['needConfirm', { needConfirm: true }, '2026-02-20'],
    ['showTime', { showTime: true }, '2026-02-20 10:00:00'],
    ['time', { picker: 'time' }, '10:00:00'],
    ['allowEmpty', { allowEmpty: [true, true] }, '2026-02-20'],
    ['allowEmpty end', { allowEmpty: [false, true] }, '2026-02-20'],
    ['allowEmpty start', { allowEmpty: [true, false] }, '2026-02-20'],
  ]

  describe.each(cases)('%s', (_, props, text) => {
    it.each([[0, 1], [1, 0]])('types into the field entered by Tab: %s -> %s', async (first, second) => {
      const { fields, focus, tab, type, values } = await setup(props)

      await focus(first)
      await tab(fields[second])
      await type(text)

      expect(document.activeElement).toBe(fields[second])
      expect(values()).toEqual(second === 1 ? ['', text] : [text, ''])
    })

    it.each([[0, 1], [1, 0]])('types into the clicked field: %s -> %s', async (first, second) => {
      const { fields, click, type, values } = await setup(props)

      await click(first)
      await click(second)
      await type(text)

      expect(document.activeElement).toBe(fields[second])
      expect(values()).toEqual(second === 1 ? ['', text] : [text, ''])
    })

    it('types into the start field after leaving and going back through the end field', async () => {
      const { fields, focus, tab, type, values, outside } = await setup(props)

      await focus(0)
      outside.focus()
      await flush()
      await focus(1)
      await tab(fields[0])
      await type(text)

      expect(document.activeElement).toBe(fields[0])
      expect(values()).toEqual([text, ''])
    })
  })

  it('selects the date of the clicked field', async () => {
    const { fields, click, pick, values, onChange } = await setup({
      defaultPickerValue: [dayjs('2026-02-01'), dayjs('2026-02-01')],
    })

    await click(0)
    await click(1)
    await pick('2026-02-20')
    expect(values()).toEqual(['', '2026-02-20'])
    expect(document.activeElement).toBe(fields[0])
    expect(onChange).not.toHaveBeenCalled()

    await pick('2026-02-10')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2026-02-10', '2026-02-20'])
  })

  it('edits the clicked field of a value that needs confirm', async () => {
    const { fields, click, pick, confirm, onChange } = await setup({ needConfirm: true, defaultValue: range })

    await click(0)
    await click(1)
    await pick('2026-02-20')
    await confirm()
    expect(document.activeElement).toBe(fields[0])
    expect(onChange).not.toHaveBeenCalled()

    await confirm()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2026-02-01', '2026-02-20'])
  })

  it.each([[0, 1], [1, 0]])('commits with one confirm after Tab confirmed the other field: %s -> %s', async (first, second) => {
    const { fields, focus, tab, click, pick, confirm, outside, onChange } = await setup({
      needConfirm: true,
      defaultValue: range,
    })

    await focus(first)
    outside.focus()
    await flush()
    await focus(second)
    await tab(fields[first])

    await click(first)
    await pick(first === 0 ? '2026-02-02' : '2026-02-20')
    await confirm()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(
      first === 0 ? ['2026-02-02', '2026-02-05'] : ['2026-02-01', '2026-02-20'],
    )
  })

  it.each([
    ['inside', false],
    ['from outside', true],
  ])('still asks for the end date after visiting both fields %s', async (_, leave) => {
    const { fields, focus, click, pick, values, outside, onChange } = await setup({
      allowEmpty: [false, true],
      defaultPickerValue: [dayjs('2026-02-01'), dayjs('2026-02-01')],
    })

    for (const index of [0, 1]) {
      await focus(index)
      if (leave) {
        outside.focus()
        await flush()
      }
    }

    await click(0)
    await pick('2026-02-10')

    expect(onChange).not.toHaveBeenCalled()
    expect(values()).toEqual(['2026-02-10', ''])
    expect(document.activeElement).toBe(fields[1])

    await pick('2026-02-20')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2026-02-10', '2026-02-20'])
  })

  it('completes the range when an allowed empty start is skipped', async () => {
    const { click, pick, onChange } = await setup({
      allowEmpty: [true, false],
      defaultPickerValue: [dayjs('2026-02-01'), dayjs('2026-02-01')],
    })

    await click(0)
    await click(1)
    await pick('2026-02-20')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['', '2026-02-20'])
  })
})
