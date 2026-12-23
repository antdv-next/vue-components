import { _el, _rs } from '@v-c/resize-observer/dist/utils/observerUtil'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import TextArea, { ResizableTextArea } from '../src'

// jsdom has no layout: every line is 20px high, and elements report a resize on demand
beforeEach(() => {
  vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLTextAreaElement) {
    return this.value.split('\n').length * 20
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

async function settle() {
  await new Promise(resolve => setTimeout(resolve, 50))
  await nextTick()
}

function resize(target: Element, width: number, height: number) {
  target.getBoundingClientRect = () => ({ width, height }) as DOMRect
  _rs?.([{ target } as ResizeObserverEntry])
  return settle()
}

describe('textarea autoSize', () => {
  it('is as high as its lines', async () => {
    const state = reactive<{ value?: string, autoSize: any }>({ value: 'a\nb', autoSize: true })
    const wrapper = mount(() => <TextArea value={state.value} autoSize={state.autoSize} style={{ color: 'red', padding: 0 }} />, { attachTo: document.body })
    const { style } = wrapper.find('textarea').element
    await settle()
    expect(style.height).toBe('40px')
    expect(style.resize).toBe('none')
    expect(style.overflowY).toBe('')
    expect(style.overflowX).toBe('')
    expect(style.color).toBe('red')

    state.value = 'a\nb\nc'
    await settle()
    expect(style.height).toBe('60px')

    state.autoSize = { minRows: 2, maxRows: 2 }
    await settle()
    expect([style.height, style.minHeight, style.maxHeight, style.overflowY]).toEqual(['40px', '40px', '40px', ''])

    state.value = 'a'
    await settle()
    expect([style.height, style.overflowY]).toEqual(['40px', 'hidden'])

    state.autoSize = false
    await settle()
    expect([style.height, style.minHeight, style.color]).toEqual(['', '', 'red'])
    wrapper.unmount()
  })

  it('grows with what is typed and shrinks when it is cleared', async () => {
    const wrapper = mount(TextArea, { props: { autoSize: { minRows: 1 }, allowClear: true }, attachTo: document.body })
    const { style } = wrapper.find('textarea').element
    await settle()
    expect(style.height).toBe('20px')
    await wrapper.find('textarea').setValue('a\nb\nc\nd')
    await settle()
    expect(style.height).toBe('80px')
    await wrapper.find('button').trigger('click')
    await settle()
    expect(style.height).toBe('20px')
    wrapper.unmount()
  })

  it('hides the overflow while it measures', async () => {
    const seen = new Set<string>()
    const wrapper = mount(TextArea, { props: { autoSize: true, value: 'a' }, attachTo: document.body })
    const element = wrapper.find('textarea').element
    await settle()
    const observer = new MutationObserver(() => seen.add(element.style.height))
    observer.observe(element, { attributes: true, attributeFilter: ['style'] })
    await wrapper.setProps({ value: 'a\nb' })
    await settle()
    observer.disconnect()
    expect([...seen].at(-1)).toBe('40px')
    expect(element.style.overflow).toBe('')
    wrapper.unmount()
  })

  it('measures again and tells when it is resized', async () => {
    const onResize = vi.fn()
    const wrapper = mount(TextArea, { props: { autoSize: true, defaultValue: 'a', onResize }, attachTo: document.body })
    const { element } = wrapper.find('textarea')
    await settle()
    onResize.mockClear()
    // The text wraps
    vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockReturnValue(100)
    await resize(element, 50, 20)
    expect(onResize).toHaveBeenCalledTimes(1)
    expect(onResize.mock.calls[0][0]).toMatchObject({ width: 50, height: 20 })
    expect(element.style.height).toBe('100px')
    wrapper.unmount()
    expect(_el!.has(element)).toBe(false)
  })

  it('is only observed for autoSize or onResize', async () => {
    const wrapper = mount(ResizableTextArea, { props: { defaultValue: 'a' }, attachTo: document.body })
    const { element } = wrapper.find('textarea')
    await settle()
    expect(_el!.has(element)).toBe(false)
    await wrapper.setProps({ autoSize: true })
    expect(_el!.has(element)).toBe(true)
    await wrapper.setProps({ autoSize: false })
    expect(_el!.has(element)).toBe(false)
    wrapper.unmount()
  })

  it('gives up the height of the wrapper once the textarea is resized', async () => {
    const wrapper = mount(TextArea, { props: { style: { height: '100px' }, showCount: true }, attachTo: document.body })
    const root = wrapper.element as HTMLElement
    await settle()
    expect(root.style.height).toBe('100px')
    // What dragging the handle does
    wrapper.find('textarea').element.style.height = '200px'
    await resize(wrapper.find('textarea').element, 50, 200)
    expect(root.style.height).toBe('auto')
    wrapper.unmount()
  })

  it('keeps the height of a pure textarea', async () => {
    const wrapper = mount(TextArea, { props: { style: { height: '100px' } }, attachTo: document.body })
    const { element } = wrapper.find('textarea')
    await settle()
    await resize(element, 50, 100)
    expect(element.style.height).toBe('100px')
    wrapper.unmount()
  })
})
