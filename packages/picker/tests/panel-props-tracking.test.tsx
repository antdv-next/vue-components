import { mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { Picker, RangePicker } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

const base = { generateConfig, locale: enUS, open: true }

async function flush() {
  for (let i = 0; i < 4; i += 1) {
    await nextTick()
  }
}

describe('panel props reads', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([
    ['date', Picker, { picker: 'date' }],
    ['datetime', Picker, { picker: 'date', showTime: true }],
    ['week', Picker, { picker: 'week' }],
    ['month', Picker, { picker: 'month' }],
    ['quarter', Picker, { picker: 'quarter' }],
    ['year', Picker, { picker: 'year' }],
    ['decade', Picker, { picker: 'year', mode: 'decade' }],
    ['range', RangePicker, { picker: 'date' }],
  ])('does not enumerate the reactive props in the render of the %s popup', async (_, Component, props) => {
    const enumerated: string[] = []
    const wrapper = mount(Component as any, {
      attachTo: document.body,
      props: { ...base, ...props },
      global: {
        mixins: [{
          renderTracked(e: any) {
            const name = (this as any).$options.name
            if (e.type === 'iterate' && !Array.isArray(e.target) && /Popup|Panel/.test(name)) {
              enumerated.push(name)
            }
          },
        }],
      },
    })
    await flush()
    const cell = document.querySelector<HTMLElement>('.vc-picker-cell')!
    cell.dispatchEvent(new MouseEvent('mouseenter'))
    await flush()
    expect(enumerated).toEqual([])
    wrapper.unmount()
  })

  it('keeps both parts of the datetime panel up to date', async () => {
    const wrapper = mount(Picker as any, {
      attachTo: document.body,
      props: { ...base, showTime: true, value: dayjs('2026-09-03 04:05:06') },
    })
    await flush()
    const selected = () => Array.from(
      document.querySelectorAll('.vc-picker-cell-selected, .vc-picker-time-panel-cell-selected'),
      cell => cell.textContent,
    )
    expect(selected()).toEqual(['3', '04', '05', '06'])

    await wrapper.setProps({ value: dayjs('2026-09-10 11:12:13') })
    await flush()
    expect(selected()).toEqual(['10', '11', '12', '13'])

    await wrapper.setProps({ disabledTime: () => ({ disabledHours: () => [0, 1] }), showTime: { hideDisabledOptions: true } })
    await flush()
    expect(document.querySelector('[data-type="hour"] li')!.textContent).toBe('02')
    wrapper.unmount()
  })
})
