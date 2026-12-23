import createNode from '@v-c/util/dist/createNode'
import KeyCode from '@v-c/util/dist/KeyCode'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createVaporApp, defineVaporComponent, nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Slider from '../../src'

function mouse(target: EventTarget, type: string, x: number, y = 0) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y })
  Object.defineProperties(event, { pageX: { value: x }, pageY: { value: y } })
  target.dispatchEvent(event)
  return nextTick()
}

function press(target: Element, keyCode: number) {
  target.dispatchEvent(new KeyboardEvent('keydown', { keyCode, bubbles: true, cancelable: true }))
  return nextTick()
}

const handles = (host: Element) => [...host.querySelectorAll<HTMLElement>('[role="slider"]')]
const values = (host: Element) => handles(host).map(handle => Number(handle.getAttribute('aria-valuenow')))

describe('slider in a plain Vapor app', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      { x: 0, y: 0, width: 100, height: 10, left: 0, top: 0, right: 100, bottom: 10 } as DOMRect,
    )
  })
  afterEach(() => vi.restoreAllMocks())

  it('renders and follows its props and attributes', async () => {
    const { host, state } = mountVapor(Slider, { 'value': 20, 'class': 'custom', 'data-a': '1' })
    const root = host.firstElementChild!
    expect([...root.classList]).toEqual(['vc-slider', 'custom', 'vc-slider-horizontal'])
    const [handle] = handles(host)
    expect(handle!.style.left).toBe('20%')
    expect(handle!.tabIndex).toBe(0)

    Object.assign(state, { value: 40, max: 80, disabled: true, class: 'other', marks: { 0: '0', 40: { label: 'half', style: { color: 'red' } } } })
    delete state['data-a']
    await nextTick()
    expect([...root.classList]).toEqual(['vc-slider', 'other', 'vc-slider-disabled', 'vc-slider-horizontal', 'vc-slider-with-marks'])
    expect(root.hasAttribute('data-a')).toBe(false)
    expect(handles(host)[0]).toBe(handle)
    expect(handle!.style.left).toBe('50%')
    expect(handle!.getAttribute('aria-disabled')).toBe('true')
    expect(handle!.hasAttribute('tabindex')).toBe(false)
    expect(host.querySelector<HTMLElement>('.vc-slider-track')!.style.width).toBe('50%')
    expect([...host.querySelectorAll('.vc-slider-mark-text')].map(mark => mark.textContent)).toEqual(['0', 'half'])
  })

  it('moves with the mouse and the keyboard', async () => {
    const onChange = vi.fn()
    const onChangeComplete = vi.fn()
    const { host } = mountVapor(Slider, { defaultValue: 20, onChange, onChangeComplete })
    const [handle] = handles(host)
    await mouse(handle!, 'mousedown', 20)
    expect(handle!.classList.contains('vc-slider-handle-dragging')).toBe(true)
    await mouse(document, 'mousemove', 60)
    await mouse(document, 'mouseup', 60)
    expect(onChange).toHaveBeenLastCalledWith(60)
    expect(onChangeComplete.mock.calls).toEqual([[60]])
    expect(document.activeElement).toBe(handle)

    await press(handle!, KeyCode.LEFT)
    expect(onChange).toHaveBeenLastCalledWith(59)
    expect(values(host)).toEqual([59])

    await mouse(host.firstElementChild!, 'mousedown', 10)
    await mouse(document, 'mouseup', 10)
    expect(values(host)).toEqual([10])
  })

  it('adds and removes handles', async () => {
    const { host } = mountVapor(Slider, { range: { editable: true }, defaultValue: [10, 50, 90] })
    await mouse(host.firstElementChild!, 'mousedown', 70)
    await mouse(document, 'mouseup', 70)
    expect(values(host)).toEqual([10, 50, 70, 90])
    await press(document.activeElement!, KeyCode.DELETE)
    expect(values(host)).toEqual([10, 50, 90])
    expect(document.activeElement).toBe(handles(host)[1])

    // Dragged out
    await mouse(handles(host)[0]!, 'mousedown', 10)
    await mouse(document, 'mousemove', 10, 500)
    await mouse(document, 'mouseup', 10, 500)
    expect(values(host)).toEqual([50, 90])
  })

  it('exposes focus and blur', () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const { host, instance } = mountVapor(Slider, { onFocus, onBlur })
    instance.focus()
    expect(document.activeElement).toBe(handles(host)[0])
    expect(onFocus).toHaveBeenCalledTimes(1)
    instance.blur()
    expect(document.activeElement).toBe(document.body)
    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  it('renders the mark slot', () => {
    const { host } = mountVapor(Slider, { marks: { 0: 'a', 100: 'b' } }, {
      mark: (props: any) => document.createTextNode(`${props.point}:${props.label}`),
    })
    expect([...host.querySelectorAll('.vc-slider-mark-text')].map(mark => mark.textContent)).toEqual(['0:a', '100:b'])
  })

  it('updates a tip of handleRender without making a new handle', async () => {
    const Tip = defineVaporComponent({
      props: ['value'],
      setup: (props: any) => {
        const tip = document.createElement('i')
        tip.textContent = `${props.value}`
        return tip
      },
    })
    const render = vi.fn((info: any) => [info.node, createNode(Tip, () => ({ value: info.value }))])
    const onBlur = vi.fn()
    const { host, state } = mountVapor(Slider, { defaultValue: 20, handleRender: render, onBlur, handleStyle: { color: 'red' } })
    const [handle] = handles(host)
    expect(handle!.style.color).toBe('red')
    expect(host.querySelector('i')!.textContent).toBe('20')
    handle!.focus()
    await press(handle!, KeyCode.RIGHT)
    expect(render).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(handle)
    expect(values(host)).toEqual([21])
    handle!.blur()
    expect(onBlur).toHaveBeenCalledTimes(1)

    state.handleRender = undefined
    await nextTick()
    expect(host.querySelector('i')).toBeNull()
    expect(handles(host)).toHaveLength(1)
    await press(handles(host)[0]!, KeyCode.RIGHT)
    expect(values(host)).toEqual([22])
  })

  it('stops a running drag on unmount', async () => {
    const onChange = vi.fn()
    const host = document.createElement('div')
    const app = createVaporApp(Slider as any, { defaultValue: 20, onChange })
    app.mount(host)
    await mouse(handles(host)[0]!, 'mousedown', 20)
    await mouse(document, 'mousemove', 30)
    expect(onChange).toHaveBeenCalledTimes(1)
    app.unmount()
    expect(host.innerHTML).toBe('')
    await mouse(document, 'mousemove', 50)
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})
