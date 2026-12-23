import { describe, expect, it, vi } from 'vitest'
import { nextTick, template } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import TextArea, { ResizableTextArea } from '../../src'
import Host from './Host.vue'

function mountTextArea(props: Record<string, any> = {}) {
  const { host, ...rest } = mountVapor(TextArea, props)
  return { ...rest, host, getRoot: () => host.firstElementChild as HTMLElement, getField: () => host.querySelector('textarea')! }
}

async function flush() {
  await nextTick()
  await nextTick()
}

async function type(field: HTMLTextAreaElement, value: string) {
  field.value = value
  field.dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}

describe('textarea in a plain Vapor app', () => {
  it('types, clears and focuses when uncontrolled', async () => {
    const onChange = vi.fn()
    const onClear = vi.fn()
    const { host, getField } = mountTextArea({ defaultValue: 'a', allowClear: true, onChange, onClear })
    expect(getField().value).toBe('a')
    await type(getField(), 'ab')
    expect(onChange.mock.calls[0]![0].target.value).toBe('ab')

    const button = host.querySelector('button')!
    button.click()
    await flush()
    expect(getField().value).toBe('')
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[1]![0].target.value).toBe('')
    expect(button.className).toContain('vc-textarea-clear-icon-hidden')
    expect(document.activeElement).toBe(getField())
  })

  it('restores a controlled value and follows later ones', async () => {
    const onChange = vi.fn()
    const { state, getField } = mountTextArea({ value: 'a', onChange })
    await type(getField(), 'ab')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(getField().value).toBe('a')
    state.value = 'c'
    await flush()
    expect(getField().value).toBe('c')
    state.value = null
    await flush()
    expect(getField().value).toBe('')
  })

  it('updates in place, and moves the root attributes to a wrapper', async () => {
    const { state, getRoot, getField } = mountTextArea({ 'class': 'x', 'style': { color: 'red' }, 'data-id': '1', 'value': 'v' })
    const field = getField()
    expect(getRoot()).toBe(field)
    Object.assign(state, { 'class': 'y', 'style': { color: 'blue', resize: 'none' }, 'data-id': '2', 'disabled': true, 'placeholder': 'p', 'rows': 4 })
    await flush()
    expect(getField()).toBe(field)
    expect(field.className).toBe('vc-textarea y vc-textarea-disabled')
    expect([field.style.color, field.style.resize]).toEqual(['blue', 'none'])
    expect(field.dataset.id).toBe('2')
    expect(field.placeholder).toBe('p')
    expect(field.rows).toBe(4)

    state.suffix = 'S'
    await flush()
    expect(getRoot().className).toBe('vc-textarea-affix-wrapper vc-textarea-disabled vc-textarea-affix-wrapper-disabled y')
    expect(getRoot().style.color).toBe('blue')
    expect(getField().className).toBe('vc-textarea vc-textarea-disabled')
    expect(getField().style.cssText).toBe('resize: none;')
    expect(getField().dataset.id).toBe('2')
    expect(getField().value).toBe('v')
    delete state.placeholder
    await flush()
    expect(getField().placeholder).toBe('')
  })

  it('counts, with text and with DOM nodes', async () => {
    const { host, state, getRoot, getField } = mountTextArea({ showCount: true, maxLength: 2, defaultValue: 'a', suffix: 'S' })
    const count = () => host.querySelector('.vc-textarea-data-count')!
    expect(count().textContent).toBe('1 / 2')
    expect(getRoot().dataset.count).toBe('1 / 2')
    await type(getField(), 'abc')
    expect(count().textContent).toBe('3 / 2')
    expect(getRoot().className).toContain('vc-textarea-out-of-range')
    expect(host.querySelector('.vc-textarea-suffix')!.textContent).toBe('S3 / 2')

    state.showCount = {
      formatter: ({ count }: any) => {
        const node = template('<b></b>')() as HTMLElement
        node.textContent = count
        return node
      },
    }
    await flush()
    expect(count().firstElementChild!.tagName).toBe('B')
    expect(getRoot().hasAttribute('data-count')).toBe(false)
    await type(getField(), 'ab')
    expect(count().textContent).toBe('2')

    state.count = { max: 3, exceedFormatter: (text: string, { max }: any) => text.slice(0, max) }
    await flush()
    await type(getField(), 'abcd')
    expect(getField().value).toBe('abc')
  })

  it('waits for the composition and for lazy', async () => {
    const onChange = vi.fn()
    const onCompositionstart = vi.fn()
    const { state, getField } = mountTextArea({ onChange: (e: any) => onChange(e.target.value), onCompositionstart })
    getField().dispatchEvent(new CompositionEvent('compositionstart'))
    expect(onCompositionstart).toHaveBeenCalledTimes(1)
    await type(getField(), 'he')
    expect(onChange).not.toHaveBeenCalled()
    getField().value = '黑'
    getField().dispatchEvent(new CompositionEvent('compositionend'))
    // Firefox tells once more
    await type(getField(), '黑')
    expect(onChange.mock.calls).toEqual([['黑']])

    state.valueModifiers = { lazy: true }
    await flush()
    await type(getField(), 'b')
    expect(onChange).toHaveBeenCalledTimes(1)
    getField().dispatchEvent(new Event('change', { bubbles: true }))
    expect(onChange.mock.calls[1]).toEqual(['b'])
  })

  it('measures its height', async () => {
    vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLTextAreaElement) {
      return this.value.split('\n').length * 20
    })
    const { state, getField } = mountTextArea({ autoSize: true, defaultValue: 'a\nb' })
    await vi.waitFor(() => expect(getField().style.height).toBe('40px'))
    await type(getField(), 'a\nb\nc')
    await vi.waitFor(() => expect(getField().style.height).toBe('60px'))
    expect(getField().style.overflow).toBe('')
    state.autoSize = false
    await flush()
    expect(getField().style.height).toBe('')
    vi.restoreAllMocks()
  })

  it('keeps the default value for the reset of a form', async () => {
    const { host, getField } = mountTextArea({ defaultValue: 'hello' })
    const form = document.createElement('form')
    form.append(...host.childNodes)
    const field = form.querySelector('textarea')!
    host.append(form)
    expect(getField()).toBe(field)
    expect(field.hasAttribute('defaultvalue')).toBe(false)
    await type(field, 'changed')
    form.reset()
    expect(field.value).toBe('hello')
    host.append(...form.childNodes)
  })

  it('exposes the same as in the Virtual DOM', async () => {
    const onFocus = vi.fn()
    const { instance, state, getField, getRoot } = mountTextArea({ defaultValue: 'abc', onFocus })
    expect(instance.resizableTextArea.textArea).toBe(getField())
    expect(instance.nativeElement).toBe(getField())
    instance.focus()
    expect(document.activeElement).toBe(getField())
    expect(onFocus).toHaveBeenCalledTimes(1)
    instance.blur()
    expect(document.activeElement).toBe(document.body)
    state.suffix = 'S'
    await flush()
    expect(instance.nativeElement).toBe(getRoot())
    expect(instance.resizableTextArea.textArea).toBe(getField())
  })

  it('follows the state of its parent and unmounts while a change is pending', async () => {
    const { host, state, instance } = mountVapor(Host, { show: true, unit: undefined })
    const field = host.querySelector('textarea')!
    await type(field, 'ab')
    expect(field.value).toBe('AB')
    expect(host.querySelector('.vc-textarea-data-count')!.textContent).toBe('2 letters')
    // The state stays the same, only the textarea has to be put right
    await type(field, 'ab')
    expect(field.value).toBe('AB')
    state.unit = 'kg'
    await flush()
    expect(host.querySelector('.vc-textarea-suffix')!.textContent).toBe('✖kg2 letters')
    expect(host.querySelector('textarea')).toBe(field)

    field.value = 'x'
    field.dispatchEvent(new Event('input'))
    state.show = false
    await flush()
    expect(host.children).toHaveLength(0)
    expect(instance.field).toBeFalsy()
  })

  it('renders ResizableTextArea on its own', async () => {
    const onChange = vi.fn()
    const { host, state, instance } = mountVapor(ResizableTextArea, { prefixCls: 'p', defaultValue: 'a', onChange })
    const field = host.querySelector('textarea')!
    expect(instance.textArea).toBe(field)
    await type(field, 'b')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(field.value).toBe('b')
    state.value = 'c'
    await flush()
    expect(field.value).toBe('c')
  })
})
