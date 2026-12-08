import type { Dayjs } from 'dayjs'
import { mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Picker from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

// https://github.com/antdv-next/vue-components/issues/160
// rc-picker evaluates `generateConfig.getNow()` on every Footer render, the Vue port
// must not cache it for the lifetime of the popup.
async function flush() {
  for (let i = 0; i < 3; i += 1) {
    await nextTick()
  }
}

const T0 = new Date('2026-01-01T08:00:00.000Z')

describe('picker Now button uses fresh time', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(T0)
  })
  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('submits the current time instead of the time the popup was first rendered', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Picker as any, {
      attachTo: document.body,
      props: { generateConfig, locale: enUS, showTime: true, open: true, onChange },
    })
    await flush()

    vi.setSystemTime(new Date(T0.getTime() + 60 * 60 * 1000))
    ;(document.querySelector('.vc-picker-now') as HTMLButtonElement).click()
    await flush()

    expect(onChange).toHaveBeenCalledTimes(1)
    const value = onChange.mock.calls[0][0] as Dayjs
    expect(value.valueOf()).toBe(T0.getTime() + 60 * 60 * 1000)
    wrapper.unmount()
  })

  it('validates disabledDate against the time of the click', async () => {
    const onChange = vi.fn()
    const cutoff = dayjs(T0).add(5, 'second')
    const wrapper = mount(Picker as any, {
      attachTo: document.body,
      props: {
        generateConfig,
        locale: enUS,
        showTime: true,
        open: true,
        onChange,
        disabledDate: (d: Dayjs) => d.isAfter(cutoff),
      },
    })
    await flush()

    // `now` is still selectable when the footer rendered, but no longer at click time
    vi.setSystemTime(new Date(T0.getTime() + 10 * 1000))
    ;(document.querySelector('.vc-picker-now') as HTMLButtonElement).click()
    await flush()

    expect(onChange).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
