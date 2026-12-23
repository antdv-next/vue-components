import { describe, expect, it, vi } from 'vitest'
import { createTextNode, nextTick, template } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Input, { BaseInput } from '../../src'
import FieldHost from '../FieldHost.vue'
import Host from './Host.vue'

function mountInput(props: Record<string, any> = {}, slots?: Record<string, any>) {
  const { host, ...rest } = mountVapor(Input, props, slots)
  return { ...rest, host, getRoot: () => host.firstElementChild as HTMLElement, getInput: () => host.querySelector('input')! }
}

async function type(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  await nextTick()
}

describe('input in a plain Vapor app', () => {
  it('types, clears and focuses when uncontrolled', async () => {
    const onChange = vi.fn()
    const { host, getInput } = mountInput({ defaultValue: 'a', allowClear: true, onChange })
    expect(getInput().value).toBe('a')
    await type(getInput(), 'ab')
    expect(onChange.mock.calls[0][0].target.value).toBe('ab')

    const button = host.querySelector('button')!
    expect(button.textContent).toBe('✖')
    button.click()
    await nextTick()
    expect(getInput().value).toBe('')
    expect(button.className).toContain('vc-input-clear-icon-hidden')
    expect(document.activeElement).toBe(getInput())
  })

  it('restores a controlled value and follows later ones', async () => {
    const onChange = vi.fn()
    const { state, getInput } = mountInput({ value: 'a', onChange })
    await type(getInput(), 'ab')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(getInput().value).toBe('a')
    state.value = 'c'
    await nextTick()
    expect(getInput().value).toBe('c')
  })

  it('updates in place, and moves the root attributes to a wrapper', async () => {
    const { state, getRoot, getInput } = mountInput({ 'class': 'x', 'style': { color: 'red' }, 'data-id': '1', 'value': 'v', 'prefix': undefined })
    const input = getInput()
    expect(getRoot()).toBe(input)
    Object.assign(state, { 'class': 'y', 'style': { color: 'blue' }, 'data-id': '2', 'disabled': true, 'placeholder': 'p' })
    await nextTick()
    expect(getInput()).toBe(input)
    expect(input.className).toBe('vc-input vc-input-disabled y')
    expect(input.style.color).toBe('blue')
    expect(input.dataset.id).toBe('2')
    expect(input.placeholder).toBe('p')

    state.prefix = 'P'
    await nextTick()
    expect(getRoot().className).toBe('vc-input-affix-wrapper vc-input-disabled vc-input-affix-wrapper-disabled y')
    expect(getInput().className).toBe('vc-input vc-input-disabled')
    expect(getInput().dataset.id).toBe('2')
    expect(getInput().value).toBe('v')
  })

  it('shows text, DOM nodes, functions and slots', async () => {
    const element = document.createElement('b')
    const { host, state } = mountInput({ prefix: element, suffix: () => 'fn', showCount: { formatter: ({ count }: any) => `n${count}` }, defaultValue: 'ab' }, {
      addonBefore: () => createTextNode('slot'),
    })
    expect(host.querySelector('.vc-input-prefix')!.firstElementChild).toBe(element)
    expect(host.querySelector('.vc-input-suffix')!.textContent).toBe('n2fn')
    expect(host.querySelector('.vc-input-group-addon')!.textContent).toBe('slot')
    state.prefix = 'text'
    await nextTick()
    expect(host.querySelector('.vc-input-prefix')!.textContent).toBe('text')
  })

  it('exposes the same as in the Virtual DOM', async () => {
    const { instance, state, getInput, getRoot } = mountInput({ defaultValue: 'abc' })
    expect(instance.input).toBe(getInput())
    expect(instance.nativeElement).toBe(getInput())
    instance.focus({ cursor: 'all' })
    expect([getInput().selectionStart, getInput().selectionEnd]).toEqual([0, 3])
    instance.blur()
    expect(document.activeElement).toBe(document.body)
    state.suffix = 'S'
    await nextTick()
    expect(instance.nativeElement).toBe(getRoot())
    expect(getRoot().tagName).toBe('SPAN')
  })

  it('follows the slots and the state of its parent', async () => {
    const { host, state } = mountVapor(Host, { show: true, unit: undefined })
    const input = host.querySelector('input')!
    expect(host.querySelector('button b')!.textContent).toBe('1')
    await type(input, 'ab')
    expect(input.value).toBe('AB')
    expect(host.querySelector('button b')!.textContent).toBe('2')
    // The state stays the same, only the input has to be put right
    await type(input, 'ab')
    expect(input.value).toBe('AB')

    state.unit = 'kg'
    await nextTick()
    expect(host.querySelector('.vc-input-suffix i')!.textContent).toBe('kg')
    expect(host.querySelector('button')!.className).toContain('has-suffix')
    expect(host.querySelector('input')).toBe(input)
    state.unit = undefined
    await nextTick()
    expect(host.querySelector('.vc-input-suffix i')).toBeNull()
  })

  it('unmounts, also while a change is pending', async () => {
    const { host, state, instance } = mountVapor(Host, { show: true, unit: 'kg' })
    const input = host.querySelector('input')!
    input.value = 'x'
    input.dispatchEvent(new Event('input'))
    state.show = false
    await nextTick()
    await nextTick()
    expect(host.children).toHaveLength(0)
    expect(instance.input).toBeFalsy()
  })
})

describe('baseInput in a plain Vapor app', () => {
  it('adds the value and its attributes to an element it is given', async () => {
    const { host, state } = mountVapor(BaseInput, { prefixCls: 'p', value: 'v', class: 'root', classNames: { variant: 'variant' } }, {
      default: () => template('<input class="own">')(),
    })
    const input = host.querySelector('input')!
    expect(host.firstElementChild).toBe(input)
    expect(input.className).toBe('own variant root')
    expect(input.value).toBe('v')
    state.value = 'w'
    await nextTick()
    expect(input.value).toBe('w')
    state.suffix = 'S'
    await nextTick()
    expect(host.firstElementChild!.className).toBe('p-affix-wrapper variant root')
    expect(host.querySelector('input')!.className).toBe('own')
    expect(host.querySelector('input')!.value).toBe('w')
  })

  it('leaves a component of our own to its parent', async () => {
    const { host, state, instance } = mountVapor(FieldHost, { value: 'v', class: 'root', suffix: undefined })
    const field = host.querySelector('textarea')!
    expect(field.title).toBe('v')
    expect(field.className).toBe('own variant root')
    expect(instance.field.el).toBe(field)
    state.suffix = 'S'
    await nextTick()
    expect(host.querySelector('textarea')!.className).toBe('own')
    expect(instance.holder.nativeElement).toBe(host.firstElementChild)
  })
})
