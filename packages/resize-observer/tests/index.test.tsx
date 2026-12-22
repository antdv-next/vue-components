// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import ResizeObserver from '../src'
import { _el, _rs } from '../src/utils/observerUtil'

let width = 0
const sizeSpy = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => width)

async function resize(element: Element, value: number) {
  width = value
  _rs!([{ target: element } as ResizeObserverEntry])
  await nextTick()
}

describe('resize observer', () => {
  afterEach(() => {
    width = 0
    vi.restoreAllMocks()
    sizeSpy.mockImplementation(() => width)
  })

  it('reports a new size once, with the latest listener', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const wrapper = mount(ResizeObserver, { props: { onResize: first }, slots: { default: () => <p /> } })
    const p = wrapper.find('p').element
    await resize(p, 10)
    await resize(p, 10)
    expect(first).toHaveBeenCalledTimes(1)
    expect(first).toHaveBeenCalledWith(expect.objectContaining({ offsetWidth: 10 }), p)

    await wrapper.setProps({ onResize: second })
    await resize(p, 20)
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('stops while disabled and after unmount', async () => {
    const wrapper = mount(ResizeObserver, { props: { disabled: true }, slots: { default: () => <p /> } })
    const p = wrapper.find('p').element
    expect(_el!.has(p)).toBe(false)
    await wrapper.setProps({ disabled: false })
    expect(_el!.has(p)).toBe(true)
    await wrapper.setProps({ disabled: true })
    expect(_el!.has(p)).toBe(false)
    await wrapper.setProps({ disabled: false })
    wrapper.unmount()
    expect(_el!.has(p)).toBe(false)
  })

  it('follows the child when it is replaced, also along with `disabled`', async () => {
    const tag = shallowRef('p')
    const disabled = shallowRef(false)
    const wrapper = mount(() => <ResizeObserver disabled={disabled.value}>{() => h(tag.value)}</ResizeObserver>)
    const p = wrapper.find('p').element
    expect(_el!.has(p)).toBe(true)

    tag.value = 'b'
    await nextTick()
    const b = wrapper.find('b').element
    expect(_el!.has(p)).toBe(false)
    expect(_el!.has(b)).toBe(true)

    tag.value = 'i'
    disabled.value = true
    await nextTick()
    expect(_el!.has(b)).toBe(false)
    expect(_el!.has(wrapper.find('i').element)).toBe(false)
  })

  it('observes the element of a component, and of a nested observer', async () => {
    const Child = defineComponent(() => () => <section />)
    const outer = vi.fn()
    const inner = vi.fn()
    const wrapper = mount(() => (
      <ResizeObserver onResize={outer}>
        <ResizeObserver onResize={inner}><Child /></ResizeObserver>
      </ResizeObserver>
    ))
    await nextTick()
    await resize(wrapper.find('section').element, 5)
    expect(outer).toHaveBeenCalledTimes(1)
    expect(inner).toHaveBeenCalledTimes(1)
  })

  it('follows a component whose root is replaced', async () => {
    const tag = shallowRef('p')
    const Child = defineComponent({ props: ['tag'], setup: props => () => h(props.tag) })
    const wrapper = mount(() => <ResizeObserver><Child tag={tag.value} /></ResizeObserver>)
    await nextTick()
    const p = wrapper.find('p').element
    expect(_el!.has(p)).toBe(true)
    tag.value = 'b'
    await nextTick()
    await nextTick()
    expect(_el!.has(p)).toBe(false)
    expect(_el!.has(wrapper.find('b').element)).toBe(true)
  })

  it('collects the sizes of a tick with their data', async () => {
    const onBatchResize = vi.fn()
    const wrapper = mount(() => (
      <ResizeObserver.Collection onBatchResize={onBatchResize}>
        <ResizeObserver data="a"><p /></ResizeObserver>
        <ResizeObserver data="b"><b /></ResizeObserver>
      </ResizeObserver.Collection>
    ))
    width = 7
    _rs!(['p', 'b'].map(tag => ({ target: wrapper.find(tag).element }) as ResizeObserverEntry))
    await nextTick()
    expect(onBatchResize).toHaveBeenCalledTimes(1)
    expect(onBatchResize.mock.calls[0][0].map((info: any) => info.data)).toEqual(['a', 'b'])
  })

  it('observes every child and warns about it, or about none', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(() => (
      <div>
        <ResizeObserver>
          <p />
          <b />
        </ResizeObserver>
      </div>
    ))
    expect(_el!.has(wrapper.find('p').element)).toBe(true)
    expect(_el!.has(wrapper.find('b').element)).toBe(true)
    expect(error.mock.calls.flat().join()).toContain('more than one child')

    mount(() => <div><ResizeObserver /></div>)
    expect(error.mock.calls.flat().join()).toContain('is empty')
  })
})
