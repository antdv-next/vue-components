import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ColorPicker, { Color } from '../src'

describe('color-picker', () => {
  it('should component render correct', () => {
    const wrapper = mount(() => <ColorPicker />)
    expect(wrapper.classes()).toContain('vc-color-picker-panel')
  })

  // react-component/color-picker#310
  it.each([
    [0, 'rgb(0, 0, 0)'],
    [0x123456, 'rgb(18, 52, 86)'],
  ] as const)('renders packed RGB color %i', async (value, background) => {
    const wrapper = mount(ColorPicker, { props: { defaultValue: value } })
    const getBackground = () =>
      (wrapper.find('.vc-color-picker-color-block-inner').element as HTMLElement).style.background

    expect(getBackground()).toBe(background)
    await wrapper.setProps({ defaultValue: undefined, value })
    expect(getBackground()).toBe(background)
    expect(new Color(value).toRgbString()).toBe(background.replace(/ /g, ''))
  })

  it.each(['', Number.NaN])('keeps the default fallback for %s', (defaultValue) => {
    const wrapper = mount(ColorPicker, { props: { defaultValue } })
    const inner = wrapper.find('.vc-color-picker-color-block-inner').element as HTMLElement
    expect(inner.style.background).toBe('rgb(22, 119, 255)')
  })
})
