import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { QRCodeCanvas, QRCodeSVG } from '../src'
import { QrCode } from '../src/libs/qrcodegen'

describe('qrcode render', () => {
  it('basic Render', () => {
    const wrapper = mount({
      render() {
        return <QRCodeCanvas value="https://www.baidu.com" />
      },
    })
    const wrapper2 = mount({
      render() {
        return <QRCodeSVG value="https://www.baidu.com" />
      },
    })
    expect(wrapper.find('canvas').exists()).toBe(true)
    expect(wrapper2.find('svg').exists()).toBe(true)
  })

  it('should pass aria attrs to root svg element', () => {
    const wrapper = mount({
      render() {
        return <QRCodeSVG value="https://www.baidu.com" aria-label="Test QR Code" />
      },
    })
    expect(wrapper.find('svg').attributes('aria-label')).toBe('Test QR Code')
  })

  it('should pass aria attrs to root canvas element', () => {
    const wrapper = mount({
      render() {
        return <QRCodeCanvas value="https://www.baidu.com" aria-label="Test QR Code" />
      },
    })
    expect(wrapper.find('canvas').attributes('aria-label')).toBe('Test QR Code')
  })

  it.each([
    ['QRCodeSVG', QRCodeSVG, 'image'],
    ['QRCodeCanvas', QRCodeCanvas, 'img'],
  ])('%s should remove the image when imageSettings is removed', async (_, Comp, selector) => {
    const imageSettings = { src: 'data:image/png;base64,', width: 10, height: 10, excavate: true }
    const wrapper = mount(Comp as any, { props: { value: 'https://www.baidu.com', imageSettings } })
    expect(wrapper.find(selector).exists()).toBe(true)

    await wrapper.setProps({ imageSettings: undefined })
    expect(wrapper.find(selector).exists()).toBe(false)

    await wrapper.setProps({ imageSettings })
    expect(wrapper.find(selector).exists()).toBe(true)
  })

  it('encodes again for a new value, not for a new size', async () => {
    const encode = vi.spyOn(QrCode, 'encodeSegments')
    const wrapper = mount(QRCodeSVG as any, { props: { value: 'a', size: 64 } })
    expect(encode).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ size: 128, fgColor: 'red', marginSize: 2 })
    expect(wrapper.find('svg').attributes('width')).toBe('128')
    expect(encode).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ value: 'b' })
    expect(encode).toHaveBeenCalledTimes(2)
  })
})
