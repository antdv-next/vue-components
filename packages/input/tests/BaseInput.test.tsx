import type { HolderRef } from '../src/interface'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, markRaw, nextTick, ref, shallowRef } from 'vue'
import { BaseInput } from '../src'
import FieldHost from './FieldHost.vue'
import Wrapper from './Wrapper.vue'

const strip = (html: string) => html.replace(/ value="[^"]*"/g, '').replace(/<!--.*?-->/g, '')

afterEach(() => {
  document.body.innerHTML = ''
})

describe('baseInput', () => {
  it('hands the value, the variant and its own attributes to the child', async () => {
    const state = shallowRef<any>({ 'prefixCls': 'p', 'value': 'v', 'classNames': { variant: 'variant' }, 'class': 'root', 'style': { left: '1px' }, 'data-id': '1' })
    const holder = shallowRef<HolderRef>()
    const wrapper = mount(() => <BaseInput ref={holder as any} {...state.value}><input class="own" style={{ top: '1px' }} /></BaseInput>)
    const input = wrapper.find('input').element
    expect(wrapper.element).toBe(input)
    expect(input.value).toBe('v')
    expect(input.className).toBe('own variant root')
    expect(input.style.cssText).toBe('top: 1px; left: 1px;')
    expect(input.dataset.id).toBe('1')
    // Only a wrapper is one of its own
    expect(holder.value!.nativeElement).toBeFalsy()

    state.value = { ...state.value, 'value': 'w', 'data-id': '2', 'title': 'late', 'hidden': true }
    await nextTick()
    expect(wrapper.find('input').element).toBe(input)
    expect(input.value).toBe('w')
    expect(input.dataset.id).toBe('2')
    expect(input.title).toBe('late')
    expect(input.hidden).toBe(true)
  })

  it('keeps them on the outermost wrapper', async () => {
    const holder = shallowRef<HolderRef>()
    const state = shallowRef<any>({ suffix: 'S' })
    const wrapper = mount(() => (
      <BaseInput ref={holder as any} prefixCls="p" value="v" class="root" data-id="1" hidden classNames={{ variant: 'variant' }} {...state.value}>
        <input class="own" />
      </BaseInput>
    ))
    expect(strip(wrapper.element.outerHTML)).toBe('<span class="p-affix-wrapper variant root" data-id="1" hidden=""><input class="own"><span class="p-suffix">S</span></span>')
    expect(wrapper.find('input').element.value).toBe('v')
    expect(holder.value!.nativeElement).toBe(wrapper.element)

    state.value = { suffix: 'S', addonAfter: 'A' }
    await nextTick()
    expect(strip(wrapper.element.outerHTML)).toBe('<span class="p-group-wrapper root" data-id="1" hidden=""><span class="p-wrapper p-group">'
      + '<span class="p-affix-wrapper variant"><input class="own"><span class="p-suffix">S</span></span>'
      + '<span class="p-group-addon">A</span></span></span>')
    expect(wrapper.find('input').element.value).toBe('v')
    expect(holder.value!.nativeElement).toBe(wrapper.element)
  })

  it('reports clicks on the wrapper and the clear button', async () => {
    const calls: string[] = []
    const wrapper = mount(() => (
      <BaseInput
        prefixCls="p"
        value="v"
        prefix="P"
        allowClear
        triggerFocus={() => calls.push('focus')}
        handleReset={() => calls.push('reset')}
        onClear={() => calls.push('clear')}
      >
        <input />
      </BaseInput>
    ), { attachTo: document.body })
    await wrapper.find('.p-prefix').trigger('click')
    expect(calls).toEqual(['focus'])
    await wrapper.find('button').trigger('click')
    expect(calls).toEqual(['focus', 'reset', 'clear', 'focus'])
  })

  it('runs a click listener of its own on the wrapper as well', async () => {
    const onClick = vi.fn()
    const triggerFocus = vi.fn()
    const wrapper = mount(() => <BaseInput prefixCls="p" prefix="P" triggerFocus={triggerFocus} {...{ onClick }}><input /></BaseInput>, { attachTo: document.body })
    await wrapper.find('.p-prefix').trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(triggerFocus).toHaveBeenCalledTimes(1)
  })

  it('updates the child when only what the child reads changes', async () => {
    const title = ref('a')
    const wrapper = mount(() => <BaseInput prefixCls="p" prefix="P"><input title={title.value} /></BaseInput>)
    title.value = 'b'
    await nextTick()
    expect(wrapper.find('input').attributes('title')).toBe('b')
  })

  it('replaces a child of another key', async () => {
    const key = ref(1)
    const wrapper = mount(() => <BaseInput prefixCls="p"><input key={key.value} /></BaseInput>)
    const input = wrapper.find('input').element
    key.value = 2
    await nextTick()
    expect(wrapper.find('input').element).not.toBe(input)
  })

  // Vapor cannot reach the props of a component in a slot: it uses the `input` slot, see there.
  it.runIf(!(BaseInput as any).__vapor)('gives a component child its props', () => {
    const Child = defineComponent({ props: ['value'], setup: props => () => <textarea title={props.value} /> })
    const wrapper = mount(() => <BaseInput prefixCls="p" value="v" class="root"><Child value="own" /></BaseInput>)
    expect(wrapper.find('textarea').attributes()).toMatchObject({ title: 'v', class: 'root' })
  })
  it('leaves the field to its parent with the `input` slot', async () => {
    const host = shallowRef<any>()
    const state = shallowRef<any>({ 'value': 'v', 'class': 'root', 'style': { left: '1px' }, 'data-id': '1' })
    const wrapper = mount(() => <FieldHost ref={host as any} {...state.value} />)
    const field = wrapper.find('textarea').element
    expect(wrapper.element).toBe(field)
    expect(field.title).toBe('v')
    expect(field.className).toBe('own variant root')
    expect(field.style.left).toBe('1px')
    expect(field.dataset.id).toBe('1')
    expect(host.value.field.el).toBe(field)

    state.value = { 'value': 'w', 'class': 'next', 'data-id': '2', 'hidden': true, 'own': 'x' }
    await nextTick()
    expect(wrapper.find('textarea').element).toBe(field)
    // Its own value, not the one of `BaseInput`
    expect(field.title).toBe('x')
    expect(field.className).toBe('own variant next')
    expect(field.style.left).toBe('')
    expect(field.dataset.id).toBe('2')
    expect(field.hidden).toBe(true)
  })

  it.each([
    ['a suffix', { suffix: 'S' }, 'own', 'p-affix-wrapper variant root'],
    ['an addon', { addonAfter: 'A' }, 'own variant', 'p-group-wrapper root'],
    ['both', { suffix: 'S', addonAfter: 'A' }, 'own', 'p-group-wrapper root'],
  ])('gives it nothing that belongs on a wrapper, with %s', async (_name, props, fieldClass, rootClass) => {
    const host = shallowRef<any>()
    const wrapper = mount(() => <FieldHost ref={host as any} value="v" class="root" data-id="1" {...props} />)
    await nextTick()
    const field = wrapper.find('textarea').element
    expect(field.className).toBe(fieldClass)
    expect(field.title).toBe('v')
    expect(field.dataset.id).toBeUndefined()
    expect(host.value.field.el).toBe(field)
    expect(host.value.holder.nativeElement).toBe(wrapper.element)
    expect((wrapper.element as HTMLElement).className).toBe(rootClass)
    expect((wrapper.element as HTMLElement).dataset.id).toBe('1')
  })

  it('updates what is in wrappers that are components', async () => {
    const components = { affixWrapper: markRaw(Wrapper), groupWrapper: markRaw(Wrapper), wrapper: markRaw(Wrapper), groupAddon: markRaw(Wrapper) }
    const state = shallowRef<any>({ value: 'v', suffix: 'S', addonAfter: 'A' })
    const wrapper = mount(() => <FieldHost components={components} {...state.value} />)
    const field = wrapper.find('textarea').element
    expect(wrapper.text()).toBe('SA')
    state.value = { value: 'w', suffix: 'S', addonAfter: 'B' }
    await nextTick()
    expect(wrapper.text()).toBe('SB')
    state.value = { value: 'x', suffix: 'T', addonAfter: 'B' }
    await nextTick()
    expect(wrapper.text()).toBe('TB')
    expect(wrapper.find('textarea').element).toBe(field)
    expect(field.title).toBe('x')
  })
})
