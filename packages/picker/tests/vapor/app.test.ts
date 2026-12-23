import createNode from '@v-c/util/dist/createNode'
import dayjs from 'dayjs'
import { describe, expect, it, vi } from 'vitest'
import { createVaporApp, nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import { Picker, RangePicker } from '../../src'
import generateConfig from '../../src/generate/dayjs'
import enUS from '../../src/locale/en_US'
import PickerPanel from '../../src/PickerPanel'
import Counter from './Counter.vue'

function mountPanel(props: Record<string, any> = {}) {
  const result = mountVapor(PickerPanel, { generateConfig, locale: enUS, defaultPickerValue: dayjs('2026-09-03'), ...props })
  const find = (selector: string) => result.host.querySelector<HTMLElement>(selector)!
  const texts = (selector: string) => Array.from(result.host.querySelectorAll(selector), el => el.textContent)
  return { ...result, find, texts }
}

describe('picker panel in a plain Vapor app', () => {
  it('selects, moves and changes its mode', async () => {
    const onChange = vi.fn()
    const { find, texts, state } = mountPanel({ onChange, 'class': 'mine', 'data-x': '1' })
    expect(find('.vc-picker-panel').className).toBe('vc-picker-panel mine')
    const cell = find('td[title="2026-09-10"]')
    cell.click()
    await nextTick()
    expect(onChange.mock.calls[0]![0].format('YYYY-MM-DD')).toBe('2026-09-10')
    expect(find('.vc-picker-cell-selected')).toBe(cell)

    find('.vc-picker-header-next-btn').click()
    await nextTick()
    expect(texts('.vc-picker-header-view button')).toEqual(['Oct', '2026'])
    expect(find('td').title).toBe('2026-09-27')

    for (const [mode, text] of [['week', '40'], ['month', 'Jan'], ['quarter', 'Q1'], ['year', '2019'], ['decade', '1990-1999']] as const) {
      state.mode = mode
      await nextTick()
      expect(find('.vc-picker-panel').children).toHaveLength(1)
      expect(find(`.vc-picker-${mode}-panel td`).textContent).toBe(text)
    }
  })

  it('selects a time, and drops the columns that are switched off', async () => {
    const onChange = vi.fn()
    const { find, texts, state } = mountPanel({ onChange, picker: 'time', defaultValue: dayjs('2026-09-03 01:02:03') })
    const hours = find('[data-type="hour"]')
    find('[data-type="hour"] [data-value="5"]').click()
    await nextTick()
    expect(onChange.mock.calls[0]![0].format('HH:mm:ss')).toBe('05:02:03')
    expect(texts('.vc-picker-time-panel-cell-selected')).toEqual(['05', '02', '03'])
    expect(find('.vc-picker-header-view').textContent).toBe('05:02:03')

    state.showTime = { showSecond: false, disabledTime: () => ({ disabledHours: () => [0, 1] }), hideDisabledOptions: true }
    await nextTick()
    expect(texts('ul')).toHaveLength(2)
    expect(find('[data-type="hour"]')).toBe(hours)
    expect(hours.querySelector('li')!.textContent).toBe('02')
  })

  it('calls cellRender for the dates that are new only, and unmounts what it made', async () => {
    const onGone = vi.fn()
    const cellRender = vi.fn((date: any, info: any) => {
      if (date.date() === 1)
        return createNode(Counter, () => ({ label: String(date.month()), onGone }))
      return date.date() === 2 ? 'two' : info.originNode
    })
    const { find, state } = mountPanel({ cellRender, prevIcon: () => document.createElement('i') })
    expect(find('.vc-picker-header-prev-btn i')).toBeTruthy()
    expect(cellRender).toHaveBeenCalledTimes(42)
    expect(find('td[title="2026-09-02"]').textContent).toBe('two')
    expect(find('td[title="2026-09-03"] > div').className).toBe('vc-picker-cell-inner')

    const counter = find('.counter')
    counter.click()
    state.value = dayjs('2026-09-01')
    state.hoverValue = [dayjs('2026-09-05')]
    await nextTick()
    expect(cellRender).toHaveBeenCalledTimes(42)
    expect(find('.vc-picker-cell-selected .counter')).toBe(counter)
    expect(counter.textContent).toBe('81')
    expect(find('.vc-picker-cell-hover').title).toBe('2026-09-05')
    expect(onGone).not.toHaveBeenCalled()

    state.cellRender = undefined
    await nextTick()
    // September and October
    expect(onGone).toHaveBeenCalledTimes(2)
    expect(find('.vc-picker-cell-selected .vc-picker-cell-inner').textContent).toBe('1')
  })
})

async function flush() {
  for (let i = 0; i < 4; i += 1)
    await nextTick()
}

describe('pickers in a plain Vapor app', () => {
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.body.querySelector<T>(selector)!
  const texts = (selector: string) => Array.from(document.body.querySelectorAll(selector), el => el.textContent)
  const values = () => Array.from(document.body.querySelectorAll('input'), input => input.value)
  const base = { generateConfig, locale: enUS, defaultPickerValue: dayjs('2026-09-03') }

  it('opens, selects a date, clears it and unmounts', async () => {
    const onChange = vi.fn()
    const onOpenChange = vi.fn()
    const onFocus = vi.fn()
    const picker: any = mountVapor(Picker, { ...base, onChange, onOpenChange, onFocus, placeholder: 'pick' })
    const input = find<HTMLInputElement>('input')
    expect(input.placeholder).toBe('pick')
    expect(picker.instance.nativeElement).toBe(find('.vc-picker'))
    picker.instance.focus()
    expect(document.activeElement).toBe(input)
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(find('.vc-picker-dropdown')).toBeNull()

    find('.vc-picker').click()
    await flush()
    expect(onOpenChange.mock.calls).toEqual([[true]])
    const cell = find('td[title="2026-09-10"]')
    cell.dispatchEvent(new MouseEvent('mouseenter'))
    await flush()
    expect(values()).toEqual(['2026-09-10'])
    expect(find('.vc-picker-input-placeholder, .vc-picker-input').className).toContain('placeholder')
    cell.click()
    await flush()
    expect(onChange.mock.calls.map(args => args[1])).toEqual(['2026-09-10'])
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])

    find('.vc-picker-clear').click()
    await flush()
    expect(values()).toEqual([''])
    expect(onChange).toHaveBeenLastCalledWith(null, null)

    picker.state.disabled = true
    picker.state.prefix = 'P'
    await flush()
    expect(input.disabled).toBe(true)
    expect(texts('.vc-picker-prefix')).toEqual(['P'])
    expect(find('input')).toBe(input)
  })

  it('reads a typed value, and keeps Vapor content that functions make', async () => {
    const onChange = vi.fn()
    const onGone = vi.fn()
    const picker = mountVapor(Picker, {
      ...base,
      defaultPickerValue: undefined,
      onChange,
      open: true,
      renderExtraFooter: (mode: string) => createNode(Counter, () => ({ label: mode, onGone })),
      panelRender: (origin: any) => [document.createElement('hr'), origin],
    })
    await flush()
    const counter = find('.vc-picker-footer-extra .counter')
    expect(find('hr + .vc-picker-panel-layout')).toBeTruthy()
    counter.click()

    const input = find<HTMLInputElement>('input')
    input.focus()
    input.value = '2026-10-05'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(texts('.vc-picker-header-view button')).toEqual(['Oct', '2026'])
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flush()
    expect(onChange.mock.calls.map(args => args[1])).toEqual(['2026-10-05'])
    // The state is alive
    expect(find('.vc-picker-footer-extra .counter')).toBe(counter)
    expect(counter.textContent).toBe('date1')

    picker.state.renderExtraFooter = undefined
    await flush()
    expect(find('.vc-picker-footer-extra')).toBeNull()
    expect(onGone).toHaveBeenCalledTimes(1)
  })

  it('shows and removes tags', async () => {
    const onChange = vi.fn()
    const { state } = mountVapor(Picker, {
      ...base,
      onChange,
      multiple: true,
      defaultValue: [dayjs('2026-09-10'), dayjs('2026-09-12')],
    })
    expect(texts('.vc-picker-selection-item-content')).toEqual(['2026-09-10', '2026-09-12'])
    find('.vc-picker-selection-item-remove').click()
    await flush()
    expect(onChange.mock.calls[0]![1]).toEqual(['2026-09-12'])

    state.tagRender = ({ label, onClose }: any) => createNode(Counter, () => ({ label, onGone: onClose }))
    await flush()
    expect(texts('.counter')).toEqual(['2026-09-120'])
  })

  it('selects a range, field by field', async () => {
    const onChange = vi.fn()
    const picker: any = mountVapor(RangePicker, { ...base, defaultPickerValue: [base.defaultPickerValue, base.defaultPickerValue], onChange, separator: 'to' })
    const [start, end] = document.body.querySelectorAll('input')
    expect(texts('.vc-picker-range-separator')).toEqual(['to'])
    picker.instance.focus({ index: 0 })
    find('.vc-picker').click()
    await flush()
    find('td[title="2026-09-10"]').click()
    await flush()
    expect(document.activeElement).toBe(end)
    expect(onChange).not.toHaveBeenCalled()
    find('td[title="2026-09-12"]').dispatchEvent(new MouseEvent('mouseenter'))
    await flush()
    expect(find('td[title="2026-09-11"]').className).toContain('in-range')
    find('td[title="2026-09-12"]').click()
    await flush()
    expect(onChange.mock.calls.map(args => args[1])).toEqual([['2026-09-10', '2026-09-12']])
    expect([start!.value, end!.value]).toEqual(['2026-09-10', '2026-09-12'])
  })

  it.each([['Picker', Picker], ['RangePicker', RangePicker]])('takes the popup of %s along when it unmounts', async (_, Component) => {
    const host = document.body.appendChild(document.createElement('div'))
    const app = createVaporApp(Component as any, { ...base, open: true })
    app.mount(host)
    await flush()
    expect(find('.vc-picker-dropdown td')).toBeTruthy()
    app.unmount()
    host.remove()
    await flush()
    expect(document.body.querySelector('[class]')).toBeNull()
  })
})
