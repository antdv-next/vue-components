import dayjs from 'dayjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { Picker, PickerPanel, RangePicker } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

// The Vapor output holds DOM templates, a server has to render the Virtual DOM one
describe.skipIf((PickerPanel as any).__vapor)('picker SSR', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it.each<[string, Record<string, any>]>([
    ['date', { showWeek: true }],
    ['date', { cellRender: (date: any) => <b key={date.date()}>{date.date()}</b> }],
    ['date', { showTime: { use12Hours: true } }],
    ['date', { hideHeader: true }],
    ['week', {}],
    ['month', {}],
    ['quarter', {}],
    ['year', {}],
    ['decade', {}],
    ['time', {}],
  ])('hydrates the panel of %s with %o', async (picker, props) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onSelect = vi.fn()
    const App = () => (
      <PickerPanel
        picker={picker as any}
        generateConfig={generateConfig}
        locale={enUS}
        value={dayjs('2026-09-10 04:05:06')}
        onSelect={onSelect}
        {...props}
      />
    )
    const host = document.body.appendChild(document.createElement('div'))
    host.innerHTML = await renderToString(createSSRApp(App))
    const cell = host.querySelector<HTMLElement>('td, li')!

    const app = createSSRApp(App)
    app.mount(host)
    await nextTick()
    expect(host.querySelector('td, li')).toBe(cell)
    cell.click()
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
  })

  const dates = [dayjs('2026-09-10'), dayjs('2026-09-20')]
  it.each<[string, any, Record<string, any>]>([
    ['Picker', Picker, { defaultValue: dates[0], prefix: 'P', suffix: 'S', placeholder: 'pick' }],
    ['Picker', Picker, { multiple: true, defaultValue: dates, removeIcon: <i>x</i> }],
    ['RangePicker', RangePicker, { defaultValue: dates, separator: <i>to</i>, suffix: () => 'S' }],
    ['RangePicker', RangePicker, { showTime: true, placeholder: ['start', 'end'] }],
  ])('hydrates a closed %s', async (_, Component, props) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const App = () => <Component generateConfig={generateConfig} locale={enUS} {...props} />
    const host = document.body.appendChild(document.createElement('div'))
    host.innerHTML = await renderToString(createSSRApp(App))
    const input = host.querySelector('input')!

    const app = createSSRApp(App)
    app.mount(host)
    await nextTick()
    expect(host.querySelector('input')).toBe(input)
    host.querySelector<HTMLElement>('.vc-picker')!.click()
    await vi.waitFor(() => expect(document.body.querySelector('.vc-picker-dropdown')).toBeTruthy())
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
  })
})
