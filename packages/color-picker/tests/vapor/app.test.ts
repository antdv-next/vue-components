import type { Color } from '../../src'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import ColorPicker, { ColorBlock } from '../../src'

function mouse(target: EventTarget, type: string, pageX: number, pageY: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperties(event, { pageX: { value: pageX }, pageY: { value: pageY } })
  target.dispatchEvent(event)
  return nextTick()
}

async function press(target: Element, key: string) {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  await nextTick()
  target.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }))
  await nextTick()
}

describe('color-picker in a plain Vapor app', () => {
  let rectSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    rectSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ x: 0, y: 0, width: 100, height: 100, left: 0, top: 0, right: 100, bottom: 100 }) as DOMRect,
    )
  })

  afterEach(() => rectSpy.mockRestore())

  const input = (host: Element, part: string, index = 0) => host.querySelectorAll<HTMLInputElement>(`.vc-color-picker-${part} input`)[index]!
  const block = (host: Element) => host.querySelector<HTMLElement>('.vc-color-picker-color-block-inner')!.style.background

  it('renders and follows its props and attributes', async () => {
    const { host, state } = mountVapor(ColorPicker, { 'value': '#ff0000', 'class': 'custom', 'data-a': '1' })
    const root = host.firstElementChild!
    expect(root.classList.contains('custom')).toBe(true)
    expect(root.getAttribute('data-a')).toBe('1')
    expect(input(host, 'slider-hue').max).toBe('359')
    expect(input(host, 'slider-hue').value).toBe('0')
    expect(host.querySelectorAll('input')).toHaveLength(4)

    // Above 100, the maximum of an input that has no `max` yet
    Object.assign(state, { value: 'hsb(300, 100%, 100%)', disabledAlpha: true, disabled: true, locale: { hue: 'Teinte' } })
    delete state['data-a']
    await nextTick()
    expect(input(host, 'slider-hue').value).toBe('300')
    expect(input(host, 'slider-hue').getAttribute('aria-label')).toBe('Teinte')
    expect(block(host)).toBe('rgb(255, 0, 255)')
    expect(host.querySelectorAll('input')).toHaveLength(3)
    expect(input(host, 'select').disabled).toBe(true)
    expect(root.className).toContain('vc-color-picker-panel-disabled')
    expect(root.hasAttribute('data-a')).toBe(false)
  })

  it('drags in the panel and on a slider', async () => {
    const onChange = vi.fn()
    const onUpdate = vi.fn()
    const onChangeComplete = vi.fn()
    const { host } = mountVapor(ColorPicker, {
      'defaultValue': 'hsb(120, 50%, 50%)',
      'valueFormat': 'hex',
      onChange,
      'onUpdate:value': onUpdate,
      onChangeComplete,
    })
    await mouse(host.querySelector('.vc-color-picker-select')!, 'mousedown', 100, 50)
    await mouse(document, 'mousemove', 100, 0)
    expect(onChange).toHaveBeenLastCalledWith('#00ff00', undefined)
    expect(onChangeComplete).not.toHaveBeenCalled()
    await mouse(document, 'mouseup', 100, 0)
    expect(onChangeComplete).toHaveBeenCalledWith('#00ff00', undefined)
    expect(block(host)).toBe('rgb(0, 255, 0)')

    await mouse(host.querySelector('.vc-color-picker-slider-hue')!, 'mousedown', 50, 0)
    await mouse(document, 'mouseup', 50, 0)
    expect(onUpdate).toHaveBeenLastCalledWith('#00ffff')
    expect(onChangeComplete).toHaveBeenLastCalledWith('#00ffff', { type: 'hue', value: 180 })
  })

  it('works with the keyboard', async () => {
    const onChange = vi.fn()
    const { host } = mountVapor(ColorPicker, { defaultValue: 'hsb(120, 50%, 50%)', onChange })
    await press(input(host, 'select'), 'ArrowDown')
    const color: Color = onChange.mock.calls[0]![0]
    expect(color.toHsbString()).toBe('hsb(120, 50%, 49%)')
    expect(document.activeElement).toBe(input(host, 'select', 1))
  })

  it('passes the panel to panelRender', async () => {
    const title = document.createElement('h1')
    const onChange = vi.fn()
    const { host, state } = mountVapor(ColorPicker, { panelRender: (panel: any) => [title, panel], onChange })
    const content = () => Array.from(host.firstElementChild!.children, el => el.className || el.tagName)
    expect(content()).toEqual(['H1', 'vc-color-picker-select', 'vc-color-picker-slider-container'])
    const saturation = input(host, 'select')
    await press(saturation, 'ArrowLeft')
    expect(onChange).toHaveBeenCalledTimes(1)
    // The panel updates, it is not made again
    expect(input(host, 'select')).toBe(saturation)
    expect(saturation.value).toBe('90')

    state.panelRender = undefined
    await nextTick()
    expect(content()).toEqual(['vc-color-picker-select', 'vc-color-picker-slider-container'])
  })

  it('takes a Vapor component as components.slider', async () => {
    const slider = Object.assign((props: any) => {
      const el = document.createElement('button')
      el.className = `custom-${props.type}`
      el.onclick = () => props.onChange(50)
      return el
    }, { __vapor: true, props: ['type', 'onChange'] })
    const onChange = vi.fn()
    const { host } = mountVapor(ColorPicker, { components: { slider }, onChange })
    expect(host.querySelector('.vc-color-picker-slider')).toBeNull()
    host.querySelector<HTMLElement>('.custom-alpha')!.click()
    expect(onChange.mock.calls[0]![0].a).toBe(0.5)
  })

  it('renders a color block as a button only when it can be clicked', async () => {
    const onClick = vi.fn()
    const { host, state } = mountVapor(ColorBlock, { color: 'red', prefixCls: 'cp', class: 'custom', onClick })
    const button = host.querySelector('button')!
    expect(button.className).toBe('cp-color-block custom')
    button.click()
    expect(onClick).toHaveBeenCalledTimes(1)
    delete state.onClick
    await nextTick()
    expect(host.firstElementChild!.tagName).toBe('DIV')
    expect(host.firstElementChild!.className).toBe('cp-color-block custom')
  })

  it('stops an active drag when it is unmounted', async () => {
    const onChange = vi.fn()
    const { host, state } = mountVapor(ColorPicker, { onChange, panelRender: undefined })
    await mouse(host.querySelector('.vc-color-picker-select')!, 'mousedown', 10, 10)
    expect(onChange).toHaveBeenCalledTimes(1)
    state.panelRender = () => null
    await nextTick()
    await mouse(document, 'mousemove', 50, 50)
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})
