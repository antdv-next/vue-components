// @vitest-environment jsdom

import type { VueWrapper } from '@vue/test-utils'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Slider from '../src'

const HANDLE_SELECTOR = '[role="slider"]'
const DRAGGING_CLASS = 'vc-slider-handle-dragging'

let wrapper: VueWrapper
// Listeners instead of `emitted()`, which does not know about Vapor components
const onChange = vi.fn()
const onChangeComplete = vi.fn()

/**
 * 拖拽期间的 `mouseup` 监听挂在 `document` 上，所以组件必须真正挂载到 DOM，
 * 事件才能沿着 document → handle 的事件路径派发。
 */
function mountSlider() {
  wrapper = mount(Slider, { props: { defaultValue: 20, onChange, onChangeComplete }, attachTo: document.body })
  return wrapper
}

/** jsdom 里 `getBoundingClientRect` 一律返回 0，这里给出一个可用的尺寸 */
function stubRect(el: Element, width = 100, height = 10) {
  vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => ({}),
  } as DOMRect)
}

/** jsdom 的 MouseEvent 不实现 pageX / pageY，需要手动定义 */
function createMouseEvent(type: string, pageX: number, pageY = 0) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'pageX', { value: pageX })
  Object.defineProperty(event, 'pageY', { value: pageY })
  return event
}

/** jsdom 不实现 TouchEvent，用普通 Event 补齐 `useDrag` 读取的字段 */
function createTouchEvent(type: string, pageX: number) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  const touch = { pageX, pageY: 0 }
  Object.defineProperty(event, 'targetTouches', { value: [touch] })
  Object.defineProperty(event, 'touches', { value: [touch] })
  return event
}

afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  onChange.mockClear()
  onChangeComplete.mockClear()
})

describe('slider drag', () => {
  it('finishes the drag when an inner element stops the mouseup propagation', async () => {
    const w = mountSlider()
    stubRect(w.element)

    const handle = w.get(HANDLE_SELECTOR).element
    handle.dispatchEvent(createMouseEvent('mousedown', 0))
    await w.vm.$nextTick()

    expect(w.get(HANDLE_SELECTOR).classes()).toContain(DRAGGING_CLASS)

    document.dispatchEvent(createMouseEvent('mousemove', 60))
    await w.vm.$nextTick()

    // 内层元素把冒泡的 mouseup 拦掉：捕获阶段监听仍须收到，否则滑块会卡在拖拽态
    handle.addEventListener('mouseup', event => event.stopPropagation(), { once: true })
    handle.dispatchEvent(createMouseEvent('mouseup', 60))
    await w.vm.$nextTick()

    expect(onChangeComplete).toHaveBeenCalledTimes(1)
    expect(w.get(HANDLE_SELECTOR).classes()).not.toContain(DRAGGING_CLASS)
  })

  it('only suppresses the native default action for the touch drag end', async () => {
    const w = mountSlider()
    stubRect(w.element)

    const handle = w.get(HANDLE_SELECTOR).element

    handle.dispatchEvent(createTouchEvent('touchstart', 0))
    await w.vm.$nextTick()

    const touchEnd = createTouchEvent('touchend', 0)
    handle.dispatchEvent(touchEnd)
    expect(touchEnd.defaultPrevented).toBe(true)

    await w.vm.$nextTick()

    // 鼠标拖拽结束时不应阻止默认行为，否则会吞掉页面其它交互
    handle.dispatchEvent(createMouseEvent('mousedown', 0))
    await w.vm.$nextTick()

    const mouseUp = createMouseEvent('mouseup', 0)
    document.dispatchEvent(mouseUp)
    expect(mouseUp.defaultPrevented).toBe(false)
  })

  it('removes its mouseup listener so a second drag is not double counted', async () => {
    const w = mountSlider()
    stubRect(w.element)

    const handle = w.get(HANDLE_SELECTOR).element

    for (let i = 0; i < 2; i += 1) {
      handle.dispatchEvent(createMouseEvent('mousedown', 0))
      await w.vm.$nextTick()

      document.dispatchEvent(createMouseEvent('mouseup', 0))
      await w.vm.$nextTick()
    }

    expect(onChangeComplete).toHaveBeenCalledTimes(2)
  })

  it('lands focus on the dragged value after the handle crosses another', async () => {
    const w = mount(Slider, {
      props: { range: true, defaultValue: [10, 30] },
      attachTo: document.body,
    })
    wrapper = w
    stubRect(w.element)

    w.findAll(HANDLE_SELECTOR)[0].element.dispatchEvent(createMouseEvent('mousedown', 0))
    await w.vm.$nextTick()

    document.dispatchEvent(createMouseEvent('mousemove', 60))
    await w.vm.$nextTick()

    document.dispatchEvent(createMouseEvent('mouseup', 60))
    await w.vm.$nextTick()

    expect(w.findAll(HANDLE_SELECTOR).map(h => h.attributes('aria-valuenow'))).toEqual(['30', '70'])
    expect(document.activeElement?.getAttribute('aria-valuenow')).toBe('70')
  })
})

// ref: react-component/slider#1101
describe('slider non-cancelable touch events', () => {
  function createSpiedTouchEvent(type: string, pageX: number, cancelable: boolean) {
    const event = new Event(type, { bubbles: true, cancelable })
    const touch = { pageX, pageY: 0 }
    Object.defineProperty(event, 'targetTouches', { value: [touch] })
    Object.defineProperty(event, 'touches', { value: [touch] })
    const preventDefault = vi.fn()
    Object.defineProperty(event, 'preventDefault', { value: preventDefault })
    return { event, preventDefault }
  }

  it('does not prevent default on non-cancelable touch events', async () => {
    const w = mountSlider()
    stubRect(w.element)
    const handle = w.get(HANDLE_SELECTOR).element

    handle.dispatchEvent(createTouchEvent('touchstart', 20))
    await w.vm.$nextTick()

    // Browser scrolling in progress: subsequent events are not cancelable
    const move = createSpiedTouchEvent('touchmove', 50, false)
    handle.dispatchEvent(move.event)
    expect(move.preventDefault).not.toHaveBeenCalled()
    expect(onChange).toHaveBeenLastCalledWith(50)

    const end = createSpiedTouchEvent('touchend', 50, false)
    handle.dispatchEvent(end.event)
    expect(end.preventDefault).not.toHaveBeenCalled()
    expect(onChangeComplete).toHaveBeenLastCalledWith(50)
  })

  it('prevents default on cancelable touchmove events', async () => {
    const w = mountSlider()
    stubRect(w.element)
    const handle = w.get(HANDLE_SELECTOR).element

    handle.dispatchEvent(createTouchEvent('touchstart', 20))
    await w.vm.$nextTick()

    const move = createSpiedTouchEvent('touchmove', 30, true)
    handle.dispatchEvent(move.event)
    expect(move.preventDefault).toHaveBeenCalledTimes(1)
  })

  it('finishes the drag when the touch is cancelled', async () => {
    const w = mountSlider()
    stubRect(w.element)
    const handle = w.get(HANDLE_SELECTOR).element

    handle.dispatchEvent(createTouchEvent('touchstart', 20))
    await w.vm.$nextTick()
    handle.dispatchEvent(createTouchEvent('touchmove', 60))
    await w.vm.$nextTick()
    expect(handle.classList.contains(DRAGGING_CLASS)).toBe(true)
    expect(onChange).toHaveBeenLastCalledWith(60)

    handle.dispatchEvent(new Event('touchcancel', { bubbles: true }))
    await w.vm.$nextTick()
    expect(handle.classList.contains(DRAGGING_CLASS)).toBe(false)
    expect(onChangeComplete.mock.calls).toEqual([[60]])

    const changeCount = onChange.mock.calls.length
    handle.dispatchEvent(createTouchEvent('touchmove', 70))
    handle.dispatchEvent(createTouchEvent('touchend', 70))
    await w.vm.$nextTick()
    expect(onChange).toHaveBeenCalledTimes(changeCount)
    expect(onChangeComplete).toHaveBeenCalledTimes(1)
  })

  it('removes the touchcancel listener when unmounted during a drag', async () => {
    wrapper = mount(Slider, { props: { onChangeComplete }, attachTo: document.body })
    stubRect(wrapper.element)
    const handle = wrapper.get(HANDLE_SELECTOR).element

    const removeListener = vi.spyOn(handle, 'removeEventListener')

    handle.dispatchEvent(createTouchEvent('touchstart', 0))
    await wrapper.vm.$nextTick()
    wrapper.unmount()

    // Vue 在组件卸载后会忽略 emit，所以直接断言监听器已被移除
    expect(removeListener).toHaveBeenCalledWith('touchcancel', expect.any(Function))
    handle.dispatchEvent(new Event('touchcancel', { bubbles: true }))
    expect(onChangeComplete).not.toHaveBeenCalled()
  })
})
