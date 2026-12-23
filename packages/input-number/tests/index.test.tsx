import type { InputNumberRef } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref, shallowRef } from 'vue'
import InputNumber from '../src'

/** Vapor also writes the `value` attribute, and Vue leaves comments for what is not rendered. */
function getHTML(el: Element) {
  return el.outerHTML.replace(/ value="[^"]*"/g, '').replace(/<!--.*?-->/g, '')
}

function mountNumber(props: Record<string, any> = {}, slots?: Record<string, any>) {
  const numberRef = shallowRef<InputNumberRef>()
  const state = shallowRef(props)
  const wrapper = mount(() => <InputNumber ref={numberRef as any} {...state.value} v-slots={slots} />, { attachTo: document.body.appendChild(document.createElement('div')) })
  const root = wrapper.element as HTMLElement
  return {
    wrapper,
    root,
    input: root.querySelector('input')!,
    api: () => numberRef.value!,
    find: (selector: string) => root.querySelector<HTMLElement>(selector),
    update: async (next: Record<string, any>) => {
      state.value = { ...state.value, ...next }
      await nextTick()
    },
  }
}

async function type(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}

async function press(input: HTMLInputElement, key: string, init = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  input.dispatchEvent(event)
  await nextTick()
  return event
}

async function blur(input: HTMLInputElement) {
  input.dispatchEvent(new FocusEvent('blur'))
  await nextTick()
}

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

const action = (name: string, label: string, extra = '', disabled = false) => `<span unselectable="on" role="button" aria-label="${label} Value" aria-disabled="${disabled}" class="vc-input-number-action vc-input-number-action-${name}${disabled ? ` vc-input-number-action-${name}-disabled` : ''}${extra}"><span unselectable="on" class="vc-input-number-action-${name}-inner"></span></span>`

describe('input-number DOM', () => {
  it('renders the input and both handlers', () => {
    const { root } = mountNumber({ 'defaultValue': 1, 'min': 1, 'max': 3, 'data-id': '1', 'id': 'a', 'placeholder': 'p' })
    expect(getHTML(root)).toBe('<div class="vc-input-number vc-input-number-mode-input">'
      + '<input autocomplete="off" role="spinbutton" aria-valuemin="1" aria-valuemax="3" aria-valuenow="1" step="1" class="vc-input-number-input" placeholder="p" data-id="1" id="a">'
      + `<div class="vc-input-number-actions">${action('up', 'Increase')}${action('down', 'Decrease', '', true)}</div></div>`)
  })

  it('puts the handlers around the input as a spinner', async () => {
    const { root, update } = mountNumber({ mode: 'spinner', prefix: 'P', suffix: 'S' })
    expect(getHTML(root)).toBe('<div class="vc-input-number vc-input-number-mode-spinner">'
      + `${action('down', 'Decrease')}<div class="vc-input-number-prefix">P</div>`
      + '<input autocomplete="off" role="spinbutton" step="1" class="vc-input-number-input">'
      + `<div class="vc-input-number-suffix">S</div>${action('up', 'Increase')}</div>`)
    await update({ controls: false })
    expect(root.querySelectorAll('[role="button"]')).toHaveLength(0)
    await update({ controls: true, mode: 'input' })
    expect(root.lastElementChild!.className).toBe('vc-input-number-actions')
  })

  it('applies the semantic classes and styles', () => {
    const names = ['root', 'actions', 'input', 'action', 'prefix', 'suffix']
    const { root, find } = mountNumber({
      className: 'own',
      style: { color: 'red' },
      prefix: 'P',
      suffix: 'S',
      classNames: Object.fromEntries(names.map(name => [name, `c-${name}`])),
      styles: Object.fromEntries(names.map((name, i) => [name, { top: `${i}px` }])),
    })
    expect(root.className).toBe('vc-input-number vc-input-number-mode-input own c-root')
    expect(root.style.cssText).toBe('top: 0px; color: red;')
    expect(names.map(name => find(`.c-${name}`)?.style.top)).toEqual([undefined, '1px', '2px', '3px', '4px', '5px'])
  })

  it('updates in place, and moves later attributes to the input', async () => {
    const { root, input, update } = mountNumber({ defaultValue: 1, disabled: true, prefixCls: 'x' })
    expect(root.className).toBe('x x-mode-input x-disabled')
    await update({ 'disabled': false, 'readOnly': true, 'data-late': '1', 'aria-label': 'l', 'step': 2, 'style': { color: 'blue' }, 'className': 'late' })
    expect(root.className).toBe('x x-mode-input late x-readonly')
    expect(root.style.color).toBe('blue')
    expect(root.querySelector('input')).toBe(input)
    expect(input.disabled).toBe(false)
    expect(input.readOnly).toBe(true)
    expect(input.step).toBe('2')
    expect(input.dataset.late).toBe('1')
    expect(input.getAttribute('aria-label')).toBe('l')
    await update({ 'data-late': undefined })
    expect(input.hasAttribute('data-late')).toBe(false)
  })

  it('marks what is no number or out of range', async () => {
    const { root, update } = mountNumber({ value: 5, max: 3 })
    expect(root.className).toContain('vc-input-number-out-of-range')
    await update({ value: 'x' })
    expect(root.className).toContain('vc-input-number-not-a-number')
    expect(root.className).not.toContain('out-of-range')
    await update({ value: 2 })
    expect(root.className).toBe('vc-input-number vc-input-number-mode-input')
  })

  it.each(['prefix', 'suffix'])('takes a node or a slot as %s, the slot first', async (name) => {
    const { find, update } = mountNumber({ [name]: <b>node</b> })
    expect(find(`.vc-input-number-${name} b`)!.textContent).toBe('node')
    await update({ [name]: undefined })
    expect(find(`.vc-input-number-${name}`)).toBeNull()
    const slotted = mountNumber({ [name]: 'prop' }, { [name]: () => <i>slot</i> })
    expect(slotted.find(`.vc-input-number-${name}`)!.textContent).toBe('slot')
  })

  it('takes a node or a slot for the handlers, and has a default', async () => {
    const { find, update } = mountNumber({ upHandler: <b>up</b>, downHandler: 'down' })
    expect(find('.vc-input-number-action-up')!.innerHTML.replace(/<!--.*?-->/g, '')).toBe('<b>up</b>')
    expect(find('.vc-input-number-action-down')!.textContent).toBe('down')
    await update({ upHandler: undefined, downHandler: '' })
    expect(find('.vc-input-number-action-up-inner')).not.toBeNull()
    expect(find('.vc-input-number-action-down-inner')).not.toBeNull()

    const slotted = mountNumber({ upHandler: 'prop' }, { upHandler: () => <i>slot</i>, downHandler: () => null })
    expect(slotted.find('.vc-input-number-action-up')!.textContent).toBe('slot')
    expect(slotted.find('.vc-input-number-action-down-inner')).not.toBeNull()
  })
})

describe('input-number typing', () => {
  it('reports numbers only, and tidies up on blur', async () => {
    const onChange = vi.fn()
    const onInput = vi.fn()
    const { input } = mountNumber({ onChange, onInput, min: 0, max: 10 })
    await type(input, '1')
    await type(input, '1a')
    expect(onChange.mock.calls).toEqual([[1]])
    expect(onInput.mock.calls).toEqual([['1'], ['1a']])
    expect(input.value).toBe('1a')
    await blur(input)
    expect(input.value).toBe('1')

    // Out of range is not reported before the blur
    await type(input, '12')
    expect(onChange).toHaveBeenCalledTimes(1)
    await blur(input)
    expect(onChange).toHaveBeenLastCalledWith(10)
    expect(input.value).toBe('10')

    await type(input, '')
    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  it('restores a controlled value on blur and Enter', async () => {
    const onChange = vi.fn()
    const onPressEnter = vi.fn()
    const { input, update } = mountNumber({ value: 5, onChange, onPressEnter })
    await type(input, '6')
    expect(onChange).toHaveBeenCalledWith(6)
    expect(input.value).toBe('6')
    await blur(input)
    expect(input.value).toBe('5')
    await type(input, '7')
    await press(input, 'Enter')
    expect(onPressEnter).toHaveBeenCalledTimes(1)
    expect(input.value).toBe('5')
    await update({ value: 8 })
    expect(input.value).toBe('8')
    await update({ value: null })
    expect(input.value).toBe('')
    expect(input.hasAttribute('aria-valuenow')).toBe(false)
  })

  it('keeps what is typed with changeOnBlur={false}', async () => {
    const { input } = mountNumber({ defaultValue: 1, changeOnBlur: false })
    await type(input, '1a')
    await blur(input)
    expect(input.value).toBe('1a')
  })

  it('formats back to the same text', async () => {
    const value = ref<any>(1)
    const wrapper = mount(() => (
      <InputNumber
        value={value.value}
        onChange={(next: any) => value.value = next}
        formatter={(text: any) => `$${text}`}
        parser={(text: any) => text.replace(/\D/g, '')}
      />
    ))
    const input = wrapper.find('input').element
    expect(input.value).toBe('$1')
    await type(input, '$1x')
    await nextTick()
    await blur(input)
    expect(input.value).toBe('$1')
    await type(input, '$12')
    await nextTick()
    expect(value.value).toBe(12)
    expect(input.value).toBe('$12')
  })

  it('puts back text that the state never differed from', async () => {
    // Both end on the text that was rendered last, so nothing has changed by the next flush
    const cut = mountNumber({ defaultValue: 123, formatter: (text: any) => String(text).slice(0, 3) })
    await type(cut.input, '1234')
    expect(cut.input.value).toBe('123')

    for (const props of [{ value: 5 }, { defaultValue: 5, max: 5 }]) {
      const { input } = mountNumber(props)
      input.value = '57'
      input.dispatchEvent(new Event('input'))
      await blur(input)
      expect(input.value).toBe('5')
    }
  })

  it('uses precision and decimalSeparator, and follows them', async () => {
    const { input, update } = mountNumber({ defaultValue: 1.5, precision: 2 })
    expect(input.value).toBe('1.50')
    await update({ decimalSeparator: ',' })
    expect(input.value).toBe('1,50')
    await type(input, '2,345')
    await blur(input)
    expect(input.value).toBe('2,35')
    await update({ precision: 1 })
    expect(input.value).toBe('2,4')
  })

  it('reports strings with stringMode', async () => {
    const onChange = vi.fn()
    const { input } = mountNumber({ defaultValue: '0.000000001', stringMode: true, step: '0.000000001', onChange })
    expect(input.value).toBe('0.000000001')
    await press(input, 'ArrowUp')
    expect(onChange).toHaveBeenCalledWith('0.000000002')
  })

  it('waits for the end of a composition', async () => {
    const calls: any[] = []
    const { input } = mountNumber({ onChange: (value: any) => calls.push(value), onCompositionStart: () => calls.push('start'), onCompositionEnd: () => calls.push('end') })
    input.dispatchEvent(new CompositionEvent('compositionstart'))
    await type(input, '1')
    expect(calls).toEqual(['start'])
    input.dispatchEvent(new CompositionEvent('compositionend'))
    await nextTick()
    expect(calls).toEqual(['start', 'end', 1])
  })

  it('takes a Chinese full stop for a point', async () => {
    const onChange = vi.fn()
    const { input } = mountNumber({ onChange })
    await type(input, '1。5')
    await new Promise(resolve => setTimeout(resolve, 40))
    expect(input.value).toBe('1.5')
    expect(onChange).toHaveBeenLastCalledWith(1.5)
  })
})

describe('input-number stepping', () => {
  it('steps with the keyboard, ten times as far with Shift', async () => {
    const onChange = vi.fn()
    const onKeyDown = vi.fn()
    const { input, update } = mountNumber({ defaultValue: 1, onChange, onKeyDown })
    expect((await press(input, 'ArrowUp')).defaultPrevented).toBe(true)
    await press(input, 'ArrowUp', { shiftKey: true })
    await press(input, 'ArrowDown')
    expect(onChange.mock.calls).toEqual([[2], [12], [11]])
    await update({ keyboard: false })
    await press(input, 'ArrowUp')
    expect(onChange).toHaveBeenCalledTimes(3)
    expect(onKeyDown).toHaveBeenCalledTimes(4)
  })

  it('steps on while a handler is held, up to the limit', async () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    const { find, input } = mountNumber({ defaultValue: 0, max: 4, onChange })
    const up = find('.vc-input-number-action-up')!
    up.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(input)
    vi.advanceTimersByTime(600)
    expect(onChange).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(200)
    expect(onChange).toHaveBeenCalledTimes(3)
    up.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    vi.advanceTimersByTime(1000)
    expect(onChange).toHaveBeenCalledTimes(3)
    await nextTick()
    expect(input.value).toBe('3')

    up.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    vi.advanceTimersByTime(5000)
    await nextTick()
    expect(input.value).toBe('4')
    expect(up.className).toContain('vc-input-number-action-up-disabled')
    expect(up.getAttribute('aria-disabled')).toBe('true')
  })

  it('stops when it is unmounted while a handler is held', async () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    const { find, wrapper } = mountNumber({ defaultValue: 0, onChange })
    find('.vc-input-number-action-up')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    wrapper.unmount()
    vi.advanceTimersByTime(2000)
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('steps with the wheel while it has the focus', async () => {
    const onStep = vi.fn()
    const { input, update } = mountNumber({ defaultValue: 0, changeOnWheel: true, onStep })
    const wheel = (deltaY: number, deltaMode = 0) => {
      const event = new WheelEvent('wheel', { deltaY, deltaMode, cancelable: true })
      input.dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(wheel(-100)).toBe(false)
    input.focus()
    await nextTick()
    expect(wheel(-60)).toBe(true)
    expect(onStep).not.toHaveBeenCalled()
    wheel(-60)
    expect(onStep).toHaveBeenLastCalledWith(1, { offset: 1, type: 'up', emitter: 'wheel' })
    wheel(3, 1)
    expect(onStep).toHaveBeenLastCalledWith(0, { offset: 1, type: 'down', emitter: 'wheel' })
    await update({ changeOnWheel: false })
    expect(wheel(-100)).toBe(false)
    expect(onStep).toHaveBeenCalledTimes(2)
  })

  it('clamps to the range, and follows it', async () => {
    const onChange = vi.fn()
    const { input, update, find } = mountNumber({ defaultValue: 9, max: 10, step: 5, onChange })
    await press(input, 'ArrowUp')
    expect(onChange).toHaveBeenLastCalledWith(10)
    await update({ max: 20 })
    expect(find('.vc-input-number-action-up')!.getAttribute('aria-disabled')).toBe('false')
    await press(input, 'ArrowUp')
    expect(onChange).toHaveBeenLastCalledWith(15)
  })
})

describe('input-number events and ref', () => {
  it('reports mouse events of the root and keeps the focus in the input', async () => {
    const names = ['onMouseDown', 'onMouseUp', 'onMouseLeave', 'onMouseMove', 'onMouseEnter', 'onMouseOut', 'onClick'] as const
    const calls: string[] = []
    const { root, input } = mountNumber(Object.fromEntries(names.map(name => [name, () => calls.push(name)])))
    for (const name of names)
      root.dispatchEvent(new MouseEvent(name.slice(2).toLowerCase(), { cancelable: true }))
    expect(calls).toEqual(names)
    expect(document.activeElement).toBe(input)
  })

  it('does without any of them', () => {
    const { root } = mountNumber()
    const onError = vi.fn()
    window.addEventListener('error', onError)
    for (const name of ['mouseup', 'mouseleave', 'mousemove', 'mouseenter', 'mouseout', 'click'])
      root.dispatchEvent(new MouseEvent(name))
    window.removeEventListener('error', onError)
    expect(onError).not.toHaveBeenCalled()
  })

  it('runs listeners passed as attributes next to its own', async () => {
    const onKeydown = vi.fn()
    const onPaste = vi.fn()
    const onChange = vi.fn()
    const { input } = mountNumber({ defaultValue: 1, onKeydown, onPaste, onChange })
    await press(input, 'ArrowUp')
    input.dispatchEvent(new Event('paste'))
    expect([onKeydown, onPaste, onChange].map(fn => fn.mock.calls.length)).toEqual([1, 1, 1])
  })

  it('marks the focus', async () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const { root, input } = mountNumber({ onFocus, onBlur })
    input.focus()
    await nextTick()
    expect(root.className).toContain('vc-input-number-focused')
    input.blur()
    await nextTick()
    expect(root.className).not.toContain('focused')
    expect([onFocus, onBlur].map(fn => fn.mock.calls.length)).toEqual([1, 1])
  })

  it('exposes its elements and methods', async () => {
    const { api, root, input } = mountNumber({ defaultValue: 123 })
    expect(api().nativeElement).toBe(root)
    expect(api().input).toBe(input)
    api().focus({ cursor: 'all' })
    expect(document.activeElement).toBe(input)
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 3])
    api().blur()
    expect(document.activeElement).toBe(document.body)
  })

  it('emits update:value', async () => {
    const value = ref<any>(1)
    const wrapper = mount(() => <InputNumber v-model:value={value.value} />)
    await press(wrapper.find('input').element, 'ArrowUp')
    expect(value.value).toBe(2)
    expect(wrapper.find('input').element.value).toBe('2')
    expect(InputNumber.name).toBe('InputNumber')
  })
})
