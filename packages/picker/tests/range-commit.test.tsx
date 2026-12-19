import { mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Picker, { RangePicker } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

async function flush(wait = 0) {
  for (let i = 0; i < 4; i += 1) {
    await nextTick()
  }
  if (wait) {
    await new Promise(resolve => setTimeout(resolve, wait))
  }
  for (let i = 0; i < 4; i += 1) {
    await nextTick()
  }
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

/**
 * Typing into one field of a filled range and leaving the picker must commit the range.
 * Ported from react-component/picker#1031 (upstream fix for the same bug on React).
 */
describe('picker range typed edit of one field', () => {
  let cleanup: VoidFunction | undefined

  afterEach(() => {
    cleanup?.()
    cleanup = undefined
  })

  async function setup(props: Record<string, any> = {}) {
    const onChange = vi.fn()
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    const wrapper = mountRange({ onChange, ...props })
    await flush()

    cleanup = () => {
      wrapper.unmount()
      outside.remove()
    }

    const inputWrappers = wrapper.findAll('input')
    const fields = inputWrappers.map(input => input.element as HTMLInputElement)

    return {
      wrapper,
      onChange,
      fields,
      values: () => fields.map(field => field.value),
      /** Click a field to focus it and open the popup */
      click: async (index: number) => {
        fields[index].dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
        fields[index].focus()
        await flush()
        fields[index].dispatchEvent(new MouseEvent('click', { bubbles: true }))
        await flush()
      },
      /** Type text into the field and dispatch the native input event */
      type: async (index: number, text: string) => {
        fields[index].value = text
        fields[index].dispatchEvent(new Event('input', { bubbles: true }))
        await flush()
      },
      keyDown: async (index: number, key: string) => {
        fields[index].dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
        await flush(30)
      },
      /** Move focus to an element outside the picker and wait for the delayed popup close */
      leave: async () => {
        outside.focus()
        await flush(30)
      },
    }
  }

  const filledRange = () => [
    dayjs('2000-01-01'),
    dayjs('2000-01-05'),
  ]

  it('commits a typed end date on blur', async () => {
    const { click, type, leave, onChange, values } = await setup({ defaultValue: filledRange() })

    await click(1)
    await type(1, '2000-01-09')
    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2000-01-01', '2000-01-09'])
    expect(values()).toEqual(['2000-01-01', '2000-01-09'])
  })

  it('commits a typed start date on blur', async () => {
    const { click, type, leave, onChange, values } = await setup({ defaultValue: filledRange() })

    await click(0)
    await type(0, '1999-12-28')
    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['1999-12-28', '2000-01-05'])
    expect(values()).toEqual(['1999-12-28', '2000-01-05'])
  })

  it('keeps Enter moving to the other field, and leaving then commits', async () => {
    const { click, type, keyDown, leave, fields, onChange } = await setup({ defaultValue: filledRange() })

    await click(1)
    await type(1, '2000-01-09')
    await keyDown(1, 'Enter')

    expect(onChange).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(fields[0])

    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2000-01-01', '2000-01-09'])
  })

  it('allowEmpty: a typed start on an empty end commits on blur', async () => {
    const onChange = vi.fn()
    const { click, type, leave, values } = await setup({
      allowEmpty: [false, true],
      defaultValue: [dayjs('2000-01-01'), null],
      onChange,
    })

    await click(0)
    await type(0, '2000-01-03')
    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2000-01-03', ''])
    expect(values()).toEqual(['2000-01-03', ''])
  })

  it('reverts a typed date rejected by disabledDate on blur, then commits the next valid edit', async () => {
    const onChange = vi.fn()
    const { click, type, leave, values } = await setup({
      defaultValue: filledRange(),
      disabledDate: (date: any, { from }: any) => !!from && Math.abs(date.diff(from, 'day')) > 7,
      onChange,
    })

    await click(1)
    await type(1, '2000-01-20')
    await leave()

    expect(onChange).not.toHaveBeenCalled()
    expect(values()).toEqual(['2000-01-01', '2000-01-05'])

    await click(1)
    await type(1, '2000-01-07')
    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2000-01-01', '2000-01-07'])
    expect(values()).toEqual(['2000-01-01', '2000-01-07'])
  })

  it('orders a typed end before the start on blur when order is enabled by default', async () => {
    const onChange = vi.fn()
    const { click, type, leave, values } = await setup({ defaultValue: filledRange(), onChange })

    await click(1)
    await type(1, '1999-12-28')
    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['1999-12-28', '2000-01-01'])
    expect(values()).toEqual(['1999-12-28', '2000-01-01'])
  })

  it('order=false commits a typed end before the start as typed', async () => {
    const onChange = vi.fn()
    const { click, type, leave } = await setup({
      order: false,
      defaultValue: [dayjs('2000-01-05'), dayjs('2000-01-09')],
      onChange,
    })

    await click(1)
    await type(1, '2000-01-01')
    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2000-01-05', '2000-01-01'])
  })

  it('does not commit a typed start when the empty end is required', async () => {
    const onChange = vi.fn()
    const { click, type, leave } = await setup({ onChange })

    await click(0)
    await type(0, '2000-01-03')
    await leave()

    expect(onChange).not.toHaveBeenCalled()
  })

  it('keeps Escape discarding a typed date', async () => {
    const onChange = vi.fn()
    const { click, type, keyDown, values } = await setup({
      defaultValue: filledRange(),
      onChange,
    })

    await click(1)
    await type(1, '2000-01-09')
    await keyDown(1, 'Escape')

    expect(onChange).not.toHaveBeenCalled()
    expect(values()).toEqual(['2000-01-01', '2000-01-05'])
  })

  // Upstream keeps the range uncommitted here and pulls the focus back to the start field.
  it('commits a typed end date when leaving with Tab', async () => {
    const { click, type, keyDown, leave, fields, onChange, values } = await setup({ defaultValue: filledRange() })

    await click(1)
    await type(1, '2000-01-09')
    await keyDown(1, 'Tab')

    expect(onChange).not.toHaveBeenCalled()

    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2000-01-01', '2000-01-09'])
    expect(values()).toEqual(['2000-01-01', '2000-01-09'])
    expect(fields).not.toContain(document.activeElement)
  })

  it('commits a typed end date after Tab and focusing the same field again', async () => {
    const { click, type, keyDown, leave, fields, wrapper, onChange } = await setup({
      allowClear: true,
      defaultValue: filledRange(),
    })

    await click(1)
    await type(1, '2000-01-09')
    await keyDown(1, 'Tab')
    wrapper.find<HTMLElement>('button[class*="clear"]').element.focus()
    await flush(30)
    fields[1].focus()
    await flush(30)
    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2000-01-01', '2000-01-09'])
  })

  it('commits a typed end date and closes when Tab leaves through the clear button', async () => {
    const onBlur = vi.fn()
    const onOpenChange = vi.fn()
    const { click, type, keyDown, leave, wrapper, onChange } = await setup({
      allowClear: true,
      defaultValue: filledRange(),
      onBlur,
      onOpenChange,
    })

    await click(1)
    await type(1, '2000-01-09')
    await keyDown(1, 'Tab')
    wrapper.find<HTMLElement>('button[class*="clear"]').element.focus()
    await flush(30)

    expect(onChange).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
    onBlur.mockClear()

    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2000-01-01', '2000-01-09'])
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    // Already sent when the focus left the field
    expect(onBlur).not.toHaveBeenCalled()
    expect(wrapper.find('.vc-picker-focused').exists()).toBe(false)
  })

  it('keeps Escape discarding a typed date after Tab moves to the clear button', async () => {
    const { click, type, keyDown, leave, wrapper, onChange, values } = await setup({
      allowClear: true,
      defaultValue: filledRange(),
    })

    await click(1)
    await type(1, '2000-01-09')
    await keyDown(1, 'Tab')
    const clear = wrapper.find<HTMLElement>('button[class*="clear"]').element
    clear.focus()
    await flush(30)
    clear.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flush(30)
    expect(values()).toEqual(['2000-01-01', '2000-01-05'])

    await leave()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('submits a preset once after a typed date when the value is controlled', async () => {
    const { click, type, keyDown, onChange } = await setup({
      value: filledRange(),
      presets: [{ label: 'Preset', value: [dayjs('2001-01-01'), dayjs('2001-01-02')] }],
    })

    await click(1)
    await type(1, '2000-01-09')
    await keyDown(1, 'Tab')
    document.querySelector<HTMLElement>('.vc-picker-presets li')!.click()
    await flush(30)

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['2001-01-01', '2001-01-02'])
  })

  it('commits once when Tab moves from a typed start to the end field', async () => {
    const { click, type, keyDown, leave, fields, onChange } = await setup({ defaultValue: filledRange() })

    await click(0)
    await type(0, '1999-12-28')
    await keyDown(0, 'Tab')
    fields[1].focus()
    await flush(30)
    await leave()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][1]).toEqual(['1999-12-28', '2000-01-05'])
  })

  it('reverts a typed date rejected by disabledDate when leaving with Tab', async () => {
    const { click, type, keyDown, leave, onChange, values } = await setup({
      defaultValue: filledRange(),
      disabledDate: (date: any, { from }: any) => !!from && Math.abs(date.diff(from, 'day')) > 7,
    })

    await click(1)
    await type(1, '2000-01-20')
    await keyDown(1, 'Tab')
    await leave()

    expect(onChange).not.toHaveBeenCalled()
    expect(values()).toEqual(['2000-01-01', '2000-01-05'])
  })

  it('keeps Tab moving back to a required empty start after a typed end', async () => {
    const { click, type, keyDown, leave, fields, onChange } = await setup()

    await click(1)
    await type(1, '2000-01-09')
    await keyDown(1, 'Tab')
    await leave()

    expect(onChange).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(fields[0])
  })

  it('needConfirm: leaving with Tab still discards a typed date', async () => {
    const { click, type, keyDown, leave, onChange, values } = await setup({
      needConfirm: true,
      defaultValue: filledRange(),
    })

    await click(1)
    await type(1, '2000-01-09')
    await keyDown(1, 'Tab')
    await leave()

    expect(onChange).not.toHaveBeenCalled()
    expect(values()).toEqual(['2000-01-01', '2000-01-05'])
  })

  it('does not fire change when Tab leaves an untouched range', async () => {
    const { click, keyDown, leave, onChange } = await setup({ defaultValue: filledRange() })

    await click(1)
    await keyDown(1, 'Tab')
    await leave()

    expect(onChange).not.toHaveBeenCalled()
  })
})

/**
 * A controlled value the parent does not accept must not stay on screen after the picker is left.
 * Upstream keeps showing it on blur, although Enter and Tab restore the committed value.
 */
describe('picker controlled value after leaving', () => {
  const singleValue = () => dayjs('2000-01-05')
  const rangeValue = () => [dayjs('2000-01-01'), dayjs('2000-01-05')]

  const cases = [
    { name: 'single', Component: Picker, value: singleValue, index: 0, before: ['2000-01-05'], after: ['2000-01-09'] },
    {
      name: 'range',
      Component: RangePicker,
      value: rangeValue,
      index: 1,
      before: ['2000-01-01', '2000-01-05'],
      after: ['2000-01-01', '2000-01-09'],
    },
  ]

  async function typeAndLeave(
    { Component, value, index }: (typeof cases)[number],
    onChange: (wrapper: any, next: any) => void,
  ) {
    const change = vi.fn()
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    const wrapper: any = mount(Component as any, {
      attachTo: document.body,
      props: { generateConfig, locale: enUS, value: value(), onChange: change },
    })
    change.mockImplementation((next: any) => onChange(wrapper, next))
    const fields = wrapper.findAll('input').map((input: any) => input.element as HTMLInputElement)

    fields[index].focus()
    fields[index].click()
    await flush(30)
    fields[index].value = '2000-01-09'
    fields[index].dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    outside.focus()
    await flush(30)

    return {
      change,
      values: () => fields.map((field: HTMLInputElement) => field.value),
      cleanup: () => {
        wrapper.unmount()
        outside.remove()
      },
    }
  }

  it.each(cases)('$name: shows the committed value when the parent keeps the old one', async (item) => {
    const { change, values, cleanup } = await typeAndLeave(item, () => {})

    expect(change).toHaveBeenCalledTimes(1)
    expect(values()).toEqual(item.before)
    cleanup()
  })

  it.each(cases)('$name: keeps the new value when the parent accepts it', async (item) => {
    const { change, values, cleanup } = await typeAndLeave(item, (wrapper, value) => wrapper.setProps({ value }))

    expect(change).toHaveBeenCalledTimes(1)
    expect(values()).toEqual(item.after)
    cleanup()
  })

  it.each(cases)('$name: shows the new value when the parent accepts it later', async (item) => {
    let accept: VoidFunction
    const { change, values, cleanup } = await typeAndLeave(item, (wrapper, value) => {
      accept = () => wrapper.setProps({ value })
    })
    accept!()
    await flush()

    expect(change).toHaveBeenCalledTimes(1)
    expect(values()).toEqual(item.after)
    cleanup()
  })
})
