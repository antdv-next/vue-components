import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import { QRCodeCanvas, QRCodeSVG } from '../../src'

const imageSettings = { src: 'data:image/png;base64,', width: 10, height: 10, excavate: true }

describe('qrcode in a plain Vapor app', () => {
  it('redraws the svg when its props change', async () => {
    const { host, state } = mountVapor(QRCodeSVG, { value: 'a', title: undefined, imageSettings: undefined })
    const path = () => host.querySelectorAll('path')[1]!.getAttribute('d')
    const before = path()
    expect(before).toMatch(/^M/)

    state.value = 'b'
    await nextTick()
    expect(path()).not.toBe(before)

    Object.assign(state, { title: 'code', imageSettings })
    await nextTick()
    expect(host.querySelector('title')!.textContent).toBe('code')
    expect(host.querySelector('image')!.getAttribute('href')).toBe(imageSettings.src)
  })

  it('draws the canvas and exposes toDataURL', async () => {
    const ctx = { scale: vi.fn(), fillRect: vi.fn(), fill: vi.fn(), drawImage: vi.fn() }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as any)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:')

    const { host, instance, state } = mountVapor(QRCodeCanvas, { value: 'a', size: 64, imageSettings })
    await nextTick()
    expect(host.querySelector('canvas')!.style.width).toBe('64px')
    expect(host.querySelector('img')!.style.display).toBe('none')
    expect(instance.toDataURL()).toBe('data:')

    const draws = ctx.scale.mock.calls.length
    expect(draws).toBeGreaterThan(0)
    state.size = 32
    await nextTick()
    expect(ctx.scale.mock.calls.length).toBeGreaterThan(draws)
  })
})
