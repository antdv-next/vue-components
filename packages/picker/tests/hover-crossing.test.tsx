import { mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { Picker, PickerPanel, RangePicker } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

// Vapor changes the classes in place, so nothing renders again there
const isVapor = !!(PickerPanel as any).__vapor

let updated: Record<string, number> = {}

async function flush() {
  for (let i = 0; i < 4; i += 1) {
    await nextTick()
  }
}

async function mountPicker(Component: any, props: Record<string, any> = {}) {
  const wrapper = mount(Component, {
    attachTo: document.body,
    props: {
      generateConfig,
      locale: enUS,
      open: true,
      defaultPickerValue: Component === RangePicker
        ? [dayjs('2026-09-03'), dayjs('2026-09-03')]
        : dayjs('2026-09-03'),
      ...props,
    },
    global: {
      mixins: [{
        updated(this: any) {
          const name = this.$options.name
          updated[name] = (updated[name] || 0) + 1
        },
      }],
    },
  })
  await flush()
  return wrapper
}

function findCell(text: string) {
  return Array.from(document.querySelectorAll<HTMLElement>('.vc-picker-cell-in-view'))
    .find(cell => cell.textContent === text)!
}

/** Same as the browser: both events of one mouse move, with a flush after each listener */
async function moveMouse(from: Element | null, to: Element | null, related = to) {
  from?.dispatchEvent(new MouseEvent('mouseleave', { relatedTarget: related ?? document.body }))
  await flush()
  to?.dispatchEvent(new MouseEvent('mouseenter', { relatedTarget: from ?? document.body }))
  await flush()
}

const inputValue = (index = 0) => document.querySelectorAll<HTMLInputElement>('.vc-picker-input input')[index].value

describe('hover from one item to the next', () => {
  afterEach(() => {
    updated = {}
    document.body.innerHTML = ''
  })

  it.each([
    ['Picker', Picker, 42, 1],
    ['RangePicker', RangePicker, 84, 2],
  ])('renders the %s panel once per crossed cell', async (_, Component, cellCount, panelCount) => {
    const disabledDate = vi.fn(() => false)
    const wrapper = await mountPicker(Component, { disabledDate })
    await moveMouse(null, findCell('10'))
    expect(inputValue()).toBe('2026-09-10')

    updated = {}
    disabledDate.mockClear()
    await moveMouse(findCell('10'), findCell('11'))

    expect(updated.PanelBody).toBe(isVapor ? undefined : panelCount)
    // Every cell once, and nothing of the footer. Vapor keeps the rows
    expect(disabledDate).toHaveBeenCalledTimes(isVapor ? 0 : cellCount)
    expect(inputValue()).toBe('2026-09-11')
    expect(findCell('10').classList.contains('vc-picker-cell-hover')).toBe(false)
    if (Component === Picker) {
      expect(findCell('11').classList.contains('vc-picker-cell-hover')).toBe(true)
    }

    await moveMouse(findCell('11'), null)
    expect(inputValue()).toBe('')
    expect(document.querySelector('.vc-picker-cell-hover')).toBeNull()
    wrapper.unmount()
  })

  it('finds the next cell from the content of a custom cell', async () => {
    const wrapper = await mountPicker(Picker, {
      cellRender: (date: any) => <table><tbody><tr><td><b>{date.date()}</b></td></tr></tbody></table>,
    })
    // An unrelated table inside of the cell is no sibling: clear and set as before
    await moveMouse(null, findCell('10'))
    await moveMouse(findCell('10'), findCell('11'), findCell('11').querySelector('b'))
    expect(inputValue()).toBe('2026-09-11')

    await wrapper.setProps({ cellRender: (date: any) => <b>{date.date()}</b> })
    updated = {}
    await moveMouse(findCell('11'), findCell('12'), findCell('12').querySelector('b'))
    expect(updated.PanelBody).toBe(isVapor ? undefined : 1)
    expect(inputValue()).toBe('2026-09-12')
    wrapper.unmount()
  })

  it('clears the hover when the next cell is disabled', async () => {
    const wrapper = await mountPicker(Picker, {
      disabledDate: (date: any) => date.date() === 11,
    })
    await moveMouse(null, findCell('10'))
    expect(inputValue()).toBe('2026-09-10')

    await moveMouse(findCell('10'), findCell('11'))
    expect(inputValue()).toBe('')
    expect(document.querySelector('.vc-picker-cell-hover')).toBeNull()

    await moveMouse(findCell('11'), findCell('12'))
    expect(inputValue()).toBe('2026-09-12')
    wrapper.unmount()
  })

  it('clears the hover when the mouse goes to the header', async () => {
    const wrapper = await mountPicker(Picker)
    await moveMouse(null, findCell('3'))
    findCell('3').dispatchEvent(new MouseEvent('mouseleave', { relatedTarget: document.querySelector('th') }))
    await flush()
    expect(inputValue()).toBe('')
    wrapper.unmount()
  })

  it('works with the week number column', async () => {
    const wrapper = await mountPicker(Picker, { picker: 'week' })
    const weeks = document.querySelectorAll('.vc-picker-cell-week')
    await moveMouse(null, weeks[1])
    expect(inputValue()).toBe('2026-37th')

    updated = {}
    await moveMouse(weeks[1], weeks[2])
    expect(updated.PanelBody).toBe(isVapor ? undefined : 1)
    expect(inputValue()).toBe('2026-38th')

    await moveMouse(weeks[2], null)
    expect(inputValue()).toBe('')
    wrapper.unmount()
  })

  it('works with the time columns', async () => {
    const wrapper = await mountPicker(Picker, { picker: 'time', defaultPickerValue: undefined })
    const cell = (type: string, value: number) => document.querySelector(`[data-type="${type}"] [data-value="${value}"]`)!
    await moveMouse(null, cell('hour', 3))
    expect(inputValue()).toBe('03:00:00')

    updated = {}
    await moveMouse(cell('hour', 3), cell('hour', 4))
    // The columns do not show the hovered time
    expect(updated.TimeColumn).toBeUndefined()
    expect(inputValue()).toBe('04:00:00')

    await moveMouse(cell('hour', 4), cell('minute', 5))
    expect(inputValue()).toBe('00:05:00')
    await moveMouse(cell('minute', 5), null)
    expect(inputValue()).toBe('')
    wrapper.unmount()
  })

  it('works with the presets', async () => {
    const wrapper = await mountPicker(Picker, {
      presets: [
        { label: 'A', value: dayjs('2026-09-01') },
        { label: 'B', value: () => dayjs('2026-09-02') },
      ],
    })
    const [a, b] = Array.from(document.querySelectorAll('.vc-picker-presets li'))
    await moveMouse(null, a)
    expect(inputValue()).toBe('2026-09-01')

    updated = {}
    await moveMouse(a, b)
    expect(updated.PanelBody).toBe(isVapor ? undefined : 1)
    expect(inputValue()).toBe('2026-09-02')
    expect(document.querySelector('.vc-picker-input-placeholder')).toBeTruthy()

    await moveMouse(b, null)
    expect(inputValue()).toBe('')
    expect(document.querySelector('.vc-picker-input-placeholder')).toBeNull()
    wrapper.unmount()
  })
})
