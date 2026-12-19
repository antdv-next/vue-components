import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { Picker, RangePicker } from '../src'
import dayjsGenerateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

const base = { generateConfig: dayjsGenerateConfig, locale: enUS }

describe('picker panel', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([['Picker', Picker], ['RangePicker', RangePicker]])('%s builds the panel when it opens and keeps it up to date', async (_, Component) => {
    const panelRender = vi.fn((panel: any) => panel)
    const footer = () => document.body.querySelector('.vc-picker-footer')?.textContent ?? ''
    const wrapper = mount(Component as any, {
      attachTo: document.body,
      props: { ...base, panelRender, renderExtraFooter: () => 'first' },
    })
    await nextTick()
    expect(panelRender).not.toHaveBeenCalled()

    await wrapper.setProps({ open: true })
    await nextTick()
    await nextTick()
    expect(panelRender).toHaveBeenCalled()
    expect(footer()).toContain('first')

    await wrapper.setProps({ renderExtraFooter: () => 'second' })
    await nextTick()
    expect(footer()).toContain('second')
    wrapper.unmount()
  })

  it('renders the range panel only when its state changes, not with every render of the popup', async () => {
    const renderExtraFooter = vi.fn(() => 'footer')
    const wrapper = mount(RangePicker as any, {
      attachTo: document.body,
      props: { ...base, renderExtraFooter },
    })
    await wrapper.find('input').trigger('mousedown')
    await wrapper.find('input').trigger('focus')
    await wrapper.find('input').trigger('click')
    await vi.waitFor(() => expect(document.body.querySelector('.vc-picker-footer')).toBeTruthy())
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(renderExtraFooter.mock.calls.length).toBeLessThanOrEqual(2)
    wrapper.unmount()
  })
})
