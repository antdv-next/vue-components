import type { Locale } from '../src/interface'
import { mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { Picker, PickerPanel } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

const locales = import.meta.glob<{ default: Locale }>('../src/locale/*_*.ts', { eager: true })

async function flush() {
  for (let i = 0; i < 4; i += 1) {
    await nextTick()
  }
}

describe('timeColumn cell label', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('does not build a formatter per cell when hovering', async () => {
    const wrapper = mount(Picker as any, {
      attachTo: document.body,
      props: { generateConfig, locale: enUS, picker: 'time', open: true },
    })
    await flush()
    const cells = document.querySelectorAll<HTMLElement>('.vc-picker-time-panel-cell')
    expect(cells).toHaveLength(24 + 60 + 60)

    const toLocaleString = vi.spyOn(Number.prototype, 'toLocaleString')
    const NumberFormat = vi.spyOn(Intl, 'NumberFormat')

    cells[3].dispatchEvent(new MouseEvent('mouseenter'))
    await flush()
    expect(wrapper.find('input').element.value).toBe('03:00:00')
    cells[3].dispatchEvent(new MouseEvent('mouseleave'))
    await flush()
    expect(wrapper.find('input').element.value).toBe('')

    expect(toLocaleString).not.toHaveBeenCalled()
    expect(NumberFormat).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it.each(Object.values(locales).map(({ default: locale }) => [locale.locale, locale] as const))(
    'matches toLocaleString in %s',
    (code, locale) => {
      const wrapper = mount(PickerPanel as any, {
        props: {
          generateConfig,
          locale,
          picker: 'time',
          value: dayjs('2026-09-03 01:02:03.004'),
          showTime: { showHour: true, showMinute: true, showSecond: true, showMillisecond: true, millisecondStep: 37 },
        },
      })

      for (const unit of ['hour', 'minute', 'second', 'millisecond']) {
        const cells = wrapper.findAll(`[data-type="${unit}"] li`)
        expect(cells.length).toBeGreaterThan(1)
        expect(cells.map(cell => cell.attributes('aria-label'))).toEqual(
          cells.map(cell => Number(cell.attributes('data-value')).toLocaleString(code.replace(/_/g, '-'), {
            style: 'unit',
            unit,
            unitDisplay: 'long',
          })),
        )
      }
      wrapper.unmount()
    },
  )

  it('updates the labels when the locale changes', async () => {
    const wrapper = mount(PickerPanel as any, {
      props: { generateConfig, locale: enUS, picker: 'time' },
    })
    const label = () => wrapper.find('[data-type="hour"] li[data-value="2"]').attributes('aria-label')
    expect(label()).toBe('2 hours')

    await wrapper.setProps({ locale: locales['../src/locale/de_DE.ts'].default })
    expect(label()).toBe('2 Stunden')

    await wrapper.setProps({ locale: enUS })
    expect(label()).toBe('2 hours')
    wrapper.unmount()
  })
})
