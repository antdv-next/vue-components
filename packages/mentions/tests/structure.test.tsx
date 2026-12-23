import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive, shallowRef } from 'vue'
import * as entry from '../src'
import { flush, getField, getMeasure, settle, type } from './utils'

const { default: Mentions } = entry
const isVapor = !!(Mentions as any).__vapor

/** In Vapor the static attributes come first, so there the order does not count. */
function normalize(html: string) {
  // The Virtual DOM also sets `value` as an attribute, Vapor does not
  const result = html.replace(/<!--.*?-->/g, '').replace(/ value="[^"]*"/g, '')
  return isVapor
    ? result.replace(/<\w[^>]*>/g, tag => tag.split(/(?<=^<\w+|")(?= |>)/).sort().join(''))
    : result
}

let wrapper: any
const root = () => wrapper.element.parentElement.children[0] as HTMLElement
const html = () => normalize(root().outerHTML)

function render(props: Record<string, any> = {}) {
  const state = reactive<Record<string, any>>({ ...props })
  wrapper = mount(() => <Mentions {...state} />, { attachTo: document.body })
  return state
}

// Vue ignores an event of the same millisecond as its listener
beforeEach(() => new Promise(resolve => setTimeout(resolve, 2)))

afterEach(async () => {
  wrapper?.unmount()
  wrapper = undefined
  await settle(0)
  document.body.innerHTML = ''
})

const semantic = {
  classNames: { mentions: 'm', textarea: 't', suffix: 's', variant: 'v', affixWrapper: 'a', clear: 'x' },
  styles: { textarea: { top: '1px' }, suffix: { left: '1px' }, affixWrapper: { width: '3px' }, clear: { left: '2px' } },
}

describe('mentions structure', () => {
  it('has a single root around the textarea', () => {
    render()
    expect(html()).toBe(normalize('<div class="vc-mentions vc-mentions"><textarea rows="1" class="vc-textarea"></textarea></div>'))
  })

  it('has its attributes on the root and on the textarea', () => {
    render({
      ...semantic,
      'id': 'i',
      'class': 'c',
      'className': 'cn',
      'style': { color: 'red', resize: 'none' },
      'data-x': '1',
      'rows': 3,
      'placeholder': 'p',
      'disabled': true,
      'readOnly': true,
      'defaultValue': 'a',
    })
    expect(html()).toBe(normalize(
      '<div class="vc-mentions m cn c v vc-mentions cn c" style="color: red; resize: none;">'
      + '<textarea data-x="1" id="i" rows="3" placeholder="p" readonly="" style="resize: none; top: 1px;" class="vc-textarea t vc-textarea-disabled" disabled=""></textarea></div>',
    ))
  })

  it('has a wrapper instead if there is a suffix or a clear button', () => {
    render({
      ...semantic,
      'class': 'c',
      'className': 'cn',
      'style': { color: 'red' },
      'data-x': '1',
      'defaultValue': 'a',
      'suffix': 'S',
      'allowClear': true,
      'rows': 2,
    })
    expect(html()).toBe(normalize(
      '<span class="vc-mentions-affix-wrapper vc-mentions-affix-wrapper-input-with-clear-btn a v vc-mentions cn c vc-mentions-has-suffix" style="width: 3px; color: red;">'
      + '<textarea data-x="1" rows="2" style="top: 1px;" class="vc-textarea t"></textarea>'
      + '<span class="vc-mentions-suffix s" style="left: 1px;">'
      + '<button type="button" aria-label="Clear" class="vc-mentions-clear-icon x vc-mentions-clear-icon-has-suffix" style="left: 2px;">✖</button>S</span></span>',
    ))
  })

  it.each([undefined, 'S'])('takes attributes that show up later, suffix=%s', async (suffix) => {
    const state = render({ suffix })
    state['data-a'] = '1'
    await flush()
    expect(getField().dataset.a).toBe('1')
    state.class = 'c'
    await flush()
    expect(root().classList).toContain('c')
    state.style = { color: 'red', resize: 'none' }
    await flush()
    expect(root().style.color).toBe('red')
    expect(getField().style.resize).toBe('none')
    state.placeholder = 'p'
    await flush()
    expect(getField().placeholder).toBe('p')
    state.rows = 4
    await flush()
    expect(getField().rows).toBe(4)
    state.id = 'i'
    await flush()
    expect(getField().id).toBe('i')
    for (const key of ['data-a', 'class', 'style', 'placeholder', 'rows', 'id'])
      delete state[key]
    await flush()
    expect(html()).not.toMatch(/data-a|\bc\b|color|resize|placeholder|\bid=/)
    expect(getField().rows).toBe(1)
  })

  it.each([undefined, 'S'])('drops an id while another attribute comes as undefined, suffix=%s', async (suffix) => {
    const props = shallowRef<Record<string, any>>({ id: 'a', suffix })
    wrapper = mount(() => <Mentions {...props.value} />, { attachTo: document.body })
    expect(getField().id).toBe('a')
    props.value = { 'id': undefined, suffix, 'aria-label': undefined }
    await flush()
    expect(getField().hasAttribute('id')).toBe(false)
  })

  it('prefers the resize of the textarea', async () => {
    const state = render({ style: { resize: 'none' }, styles: { textarea: { resize: 'both' } } })
    expect(getField().style.resize).toBe('both')
    state.styles = { textarea: { color: 'red' } }
    await flush()
    expect(getField().style.resize).toBe('none')
    expect(getField().style.color).toBe('red')
  })

  it('updates in place, and moves the attributes when the wrapper shows up', async () => {
    const state = render({ 'class': 'c', 'data-x': '1', 'defaultValue': 'a', 'options': [{ value: 'b', label: 'B' }] })
    const field = getField()
    state.disabled = true
    state.classNames = { textarea: 't', variant: 'v' }
    await flush()
    expect(getField()).toBe(field)
    expect(field.className).toBe('vc-textarea t vc-textarea-disabled')
    expect(root().className).toBe('vc-mentions c v vc-mentions c')
    state.disabled = false
    await flush()
    await type('a @')
    state.suffix = 'S'
    await flush()
    expect(root().className).toBe('vc-mentions-affix-wrapper v vc-mentions c vc-mentions-has-suffix')
    expect(getField().value).toBe('a @')
    expect(getField().dataset.x).toBe('1')
    // The field is another one, which starts over
    expect(getMeasure()).toBeNull()
    await type('a @', 'Shift')
    expect(getMeasure()!.parentElement).toBe(root())
    state.suffix = undefined
    await flush()
    expect(root().className).toBe('vc-mentions c v vc-mentions c')
    expect(getField().value).toBe('a @')
  })

  it('passes listeners of the textarea on', async () => {
    const onClick = vi.fn()
    const onInput = vi.fn()
    const onCompositionstart = vi.fn()
    render({ onClick, onInput, onCompositionstart })
    getField().click()
    await type('a')
    getField().dispatchEvent(new CompositionEvent('compositionstart'))
    expect([onClick, onInput, onCompositionstart].map(fn => fn.mock.calls.length)).toEqual([1, 1, 1])
  })

  it('waits for the end of a composition', async () => {
    const onChange = vi.fn()
    const state = render({ onChange })
    getField().dispatchEvent(new CompositionEvent('compositionstart'))
    await type('ni')
    expect(onChange).not.toHaveBeenCalled()
    getField().dispatchEvent(new CompositionEvent('compositionend'))
    await flush()
    expect(onChange.mock.calls).toEqual([['ni']])
    state.changeOnComposing = true
    await flush()
    getField().dispatchEvent(new CompositionEvent('compositionstart'))
    await type('niha')
    expect(onChange).toHaveBeenLastCalledWith('niha')
  })
})

describe('mentions interface', () => {
  it('has the same exports', () => {
    expect(Object.keys(entry).sort()).toEqual(['Option', 'default', 'useUnstableContext', 'useUnstableContextProvider'])
    expect((Mentions as any).name ?? (Mentions as any).__name).toBe('Mentions')
  })

  it('has the same props, and tells when a boolean is not passed', () => {
    const props = (Mentions as any).props
    expect(Object.keys(props).sort()).toEqual([
      'allowClear',
      'autoFocus',
      'autoSize',
      'changeOnComposing',
      'className',
      'classNames',
      'count',
      'defaultValue',
      'direction',
      'disabled',
      'filterOption',
      'getPopupContainer',
      'hidden',
      'id',
      'maxLength',
      'notFoundContent',
      'onBlur',
      'onChange',
      'onClear',
      'onFocus',
      'onInput',
      'onKeydown',
      'onKeyup',
      'onPopupScroll',
      'onPressEnter',
      'onResize',
      'onSearch',
      'onSelect',
      'options',
      'placeholder',
      'placement',
      'popupClassName',
      'popupRender',
      'prefix',
      'prefixCls',
      'readOnly',
      'rows',
      'silent',
      'split',
      'styles',
      'suffix',
      'transitionName',
      'validateSearch',
      'value',
      'valueModifiers',
    ])
    const booleans = Object.entries<any>(props).filter(([, { type }]) => [type].flat().includes(Boolean))
    expect(booleans.length).toBeGreaterThan(5)
    booleans.forEach(([key, prop]) => {
      expect([key, 'default' in prop, prop.default]).toEqual([key, true, undefined])
    })
  })
})
