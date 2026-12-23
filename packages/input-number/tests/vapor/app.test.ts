import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTextNode, nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import InputNumber from '../../src'
import Host from './Host.vue'

function mountNumber(props: Record<string, any> = {}, slots?: Record<string, any>) {
  const { host, ...rest } = mountVapor(InputNumber, props, slots)
  return { ...rest, host, root: host.firstElementChild as HTMLElement, input: host.querySelector('input')! }
}

function press(target: Element, type: string, init = {}) {
  target.dispatchEvent(new (type.startsWith('key') ? KeyboardEvent : MouseEvent)(type, { bubbles: true, cancelable: true, ...init }))
  return nextTick()
}

async function type(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}

describe('input-number in a plain Vapor app', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('types and steps when uncontrolled', async () => {
    const onChange = vi.fn()
    const { root, input } = mountNumber({ defaultValue: 1, max: 6, onChange })
    await type(input, '5')
    await press(input, 'keydown', { key: 'ArrowUp' })
    expect(input.value).toBe('6')
    const up = root.querySelector('.vc-input-number-action-up')!
    expect(up.getAttribute('aria-disabled')).toBe('true')
    await press(up, 'mousedown')
    await press(root.querySelector('.vc-input-number-action-down')!, 'mousedown')
    await press(root.querySelector('.vc-input-number-action-down')!, 'mouseup')
    expect(input.value).toBe('5')
    expect(onChange.mock.calls).toEqual([[5], [6], [5]])
  })

  it('restores a controlled value and follows later ones', async () => {
    const onChange = vi.fn()
    const { state, input } = mountNumber({ value: 1, onChange })
    // Within one tick, so that the state is the same again before anything renders
    input.value = '12'
    input.dispatchEvent(new Event('input'))
    input.dispatchEvent(new FocusEvent('blur'))
    await nextTick()
    expect(onChange).toHaveBeenCalledWith(12)
    expect(input.value).toBe('1')
    state.value = 20
    await nextTick()
    expect(input.value).toBe('20')
    state.precision = 1
    await nextTick()
    expect(input.value).toBe('20.0')
  })

  it('updates in place', async () => {
    const { state, root, input } = mountNumber({ 'defaultValue': 1, 'data-id': '1', 'type': 'tel' })
    expect(input.type).toBe('tel')
    Object.assign(state, { 'data-id': '2', 'disabled': true, 'className': 'c', 'style': { color: 'red' }, 'prefix': 'P', 'max': 0, 'placeholder': 'p' })
    await nextTick()
    expect(root.className).toBe('vc-input-number vc-input-number-mode-input c vc-input-number-disabled vc-input-number-out-of-range')
    expect(root.style.color).toBe('red')
    expect(root.querySelector('input')).toBe(input)
    expect(input.dataset.id).toBe('2')
    expect(input.disabled).toBe(true)
    expect(input.getAttribute('aria-valuemax')).toBe('0')
    expect(root.firstElementChild!.textContent).toBe('P')

    state.mode = 'spinner'
    await nextTick()
    expect(root.firstElementChild!.className).toContain('vc-input-number-action-down')
    expect(root.lastElementChild!.className).toContain('vc-input-number-action-up')
  })

  it('shows text, DOM nodes, functions and slots', async () => {
    const element = document.createElement('b')
    const { root, state } = mountNumber({ prefix: element, suffix: () => 'fn', upHandler: 'up' }, {
      downHandler: () => createTextNode('slot'),
    })
    expect(root.querySelector('.vc-input-number-prefix')!.firstElementChild).toBe(element)
    expect(root.querySelector('.vc-input-number-suffix')!.textContent).toBe('fn')
    expect(root.querySelector('.vc-input-number-action-up')!.textContent).toBe('up')
    expect(root.querySelector('.vc-input-number-action-down')!.textContent).toBe('slot')
    state.upHandler = undefined
    await nextTick()
    expect(root.querySelector('.vc-input-number-action-up-inner')).not.toBeNull()
  })

  it('steps with the wheel only while it has the focus', async () => {
    const { state, input, instance } = mountNumber({ defaultValue: 0, changeOnWheel: true })
    const wheel = () => {
      input.dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }))
      return nextTick()
    }
    await wheel()
    expect(input.value).toBe('0')
    instance.focus()
    await nextTick()
    await wheel()
    expect(input.value).toBe('1')
    state.changeOnWheel = false
    await nextTick()
    await wheel()
    expect(input.value).toBe('1')
  })

  it('exposes the same as in the Virtual DOM', async () => {
    const { instance, root, input } = mountNumber({ defaultValue: 123 })
    expect(instance.nativeElement).toBe(root)
    expect(instance.input).toBe(input)
    instance.focus({ cursor: 'all' })
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 3])
    instance.blur()
    expect(document.activeElement).toBe(document.body)
  })

  it('follows v-model and the slots of its parent', async () => {
    const { host, state } = mountVapor(Host, { show: true, unit: undefined })
    const input = host.querySelector('input')!
    await press(input, 'keydown', { key: 'ArrowUp' })
    expect(input.value).toBe('2')
    expect(host.querySelector('u')!.textContent).toBe('+2')
    expect(host.querySelector('button b')!.textContent).toBe('2')
    state.unit = 'kg'
    await nextTick()
    expect(host.querySelector('i')!.textContent).toBe('kg')
    expect(host.querySelector('button')!.className).toContain('has-suffix')
    host.querySelector('button')!.click()
    await nextTick()
    expect(input.value).toBe('')
    expect(document.activeElement).toBe(input)
  })

  it('stops stepping when it is unmounted', async () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    const Wrapper = mountVapor(Host, { show: true })
    const { root, instance } = mountNumber({ defaultValue: 0, onChange })
    expect(instance.input).toBeTruthy()
    root.querySelector('.vc-input-number-action-up')!.dispatchEvent(new MouseEvent('mousedown'))
    vi.advanceTimersByTime(800)
    expect(onChange).toHaveBeenCalledTimes(3)
    root.querySelector('.vc-input-number-action-up')!.dispatchEvent(new MouseEvent('mouseleave'))
    vi.advanceTimersByTime(1000)
    expect(onChange).toHaveBeenCalledTimes(3)

    const input = Wrapper.host.querySelector('input')!
    Wrapper.host.querySelector('.vc-input-number-action-up')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    Wrapper.state.show = false
    await nextTick()
    expect(Wrapper.host.children).toHaveLength(0)
    expect(vi.getTimerCount()).toBe(0)
    expect(input.isConnected).toBe(false)
    expect(Wrapper.instance.input).toBeFalsy()
  })
})
