// @vitest-environment jsdom

import type { VueWrapper } from '@vue/test-utils'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Slider from '../src'

const HANDLE_SELECTOR = '[role="slider"]'
const DRAGGING_CLASS = 'vc-slider-handle-dragging'

let wrapper: VueWrapper

/**
 * 拖拽期间的 `mouseup` 监听挂在 `document` 上，所以组件必须真正挂载到 DOM，
 * 事件才能沿着 document → handle 的事件路径派发。
 */
function mountSlider() {
  wrapper = mount(Slider, { props: { defaultValue: 20 }, attachTo: document.body })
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
function createMouseEvent(type: string, pageX: number, pageY = 0, init: MouseEventInit = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, ...init })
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

    expect(w.emitted('changeComplete')).toHaveLength(1)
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

    expect(w.emitted('changeComplete')).toHaveLength(2)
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
    expect(w.emitted('change')?.at(-1)).toEqual([50])

    const end = createSpiedTouchEvent('touchend', 50, false)
    handle.dispatchEvent(end.event)
    expect(end.preventDefault).not.toHaveBeenCalled()
    expect(w.emitted('changeComplete')?.at(-1)).toEqual([50])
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
    expect(w.emitted('change')?.at(-1)).toEqual([60])

    handle.dispatchEvent(new Event('touchcancel', { bubbles: true }))
    await w.vm.$nextTick()
    expect(handle.classList.contains(DRAGGING_CLASS)).toBe(false)
    expect(w.emitted('changeComplete')).toEqual([[60]])

    const changeCount = w.emitted('change')!.length
    handle.dispatchEvent(createTouchEvent('touchmove', 70))
    handle.dispatchEvent(createTouchEvent('touchend', 70))
    await w.vm.$nextTick()
    expect(w.emitted('change')).toHaveLength(changeCount)
    expect(w.emitted('changeComplete')).toHaveLength(1)
  })

  it('removes the touchcancel listener when unmounted during a drag', async () => {
    const onChangeComplete = vi.fn()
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

// ref: react-component/slider#1117
describe('slider track drag', () => {
  async function dragTrack(props: Record<string, any>, from: number, ...moves: number[]) {
    wrapper = mount(Slider, {
      props: { range: { draggableTrack: true }, ...props } as any,
      attachTo: document.body,
    })
    stubRect(wrapper.element)

    wrapper.get('.vc-slider-track').element.dispatchEvent(createMouseEvent('mousedown', from))
    await wrapper.vm.$nextTick()
    for (const x of moves) {
      document.dispatchEvent(createMouseEvent('mousemove', x))
      await wrapper.vm.$nextTick()
    }
    document.dispatchEvent(createMouseEvent('mouseup', moves[moves.length - 1]))
    await wrapper.vm.$nextTick()
  }

  it('measures each track move from the start of the drag', async () => {
    await dragTrack({ defaultValue: [20, 50] }, 35, 45, 55, 35)
    expect(wrapper.emitted('change')).toEqual([[[30, 60]], [[40, 70]], [[20, 50]]])
    expect(wrapper.emitted('changeComplete')).toEqual([[[20, 50]]])
  })

  it('keeps decimal values aligned with step', async () => {
    await dragTrack({ min: 0, max: 1, step: 0.1, defaultValue: [0.1, 0.2] }, 10, 20)
    expect(wrapper.emitted('change')?.at(-1)).toEqual([[0.2, 0.3]])
    expect(wrapper.emitted('changeComplete')?.at(-1)).toEqual([[0.2, 0.3]])
  })

  it('keeps the distance between handles when leaving a mark', async () => {
    await dragTrack({ step: 10, marks: { 24: '24' }, defaultValue: [0, 24] }, 0, 10)
    expect(wrapper.emitted('change')?.at(-1)).toEqual([[10, 34]])
  })

  it('keeps values in exponent notation', async () => {
    await dragTrack({
      min: 0,
      max: 4e-7,
      step: 1e-7,
      marks: { 1e-7: '1', 2e-7: '2', 3e-7: '3' },
      defaultValue: [1e-7, 2e-7],
    }, 25, 50)
    expect(wrapper.emitted('change')?.at(-1)).toEqual([[2e-7, 3e-7]])
  })
})

// ref: react-component/slider#1118
describe('slider in another document', () => {
  let frame: HTMLIFrameElement
  let doc: Document

  beforeEach(() => {
    frame = document.body.appendChild(document.createElement('iframe'))
    doc = frame.contentDocument!
  })

  function mountInFrame(props: Record<string, any> = {}) {
    const container = doc.body.appendChild(doc.createElement('div'))
    wrapper = mount(Slider, { props, attachTo: container })
    stubRect(wrapper.element)
    return wrapper
  }

  it('tracks mouse drags in the document of the slider', async () => {
    const w = mountInFrame({ defaultValue: 50 })
    const handle = w.get(HANDLE_SELECTOR).element

    handle.dispatchEvent(createMouseEvent('mousedown', 50))
    await w.vm.$nextTick()

    document.dispatchEvent(createMouseEvent('mousemove', 90))
    expect(w.emitted('change')).toBeUndefined()

    doc.dispatchEvent(createMouseEvent('mousemove', 70))
    doc.dispatchEvent(createMouseEvent('mouseup', 70))
    await w.vm.$nextTick()
    expect(w.emitted('change')?.at(-1)).toEqual([70])
    expect(w.emitted('changeComplete')).toEqual([[70]])

    // The drag is over, so later moves are ignored
    doc.dispatchEvent(createMouseEvent('mousemove', 80))
    expect(w.emitted('change')).toHaveLength(1)
  })

  it('removes the listeners from that document when unmounted during a drag', async () => {
    const w = mountInFrame({ defaultValue: 50 })
    const addListener = vi.spyOn(doc, 'addEventListener')
    const removeListener = vi.spyOn(doc, 'removeEventListener')

    w.get(HANDLE_SELECTOR).element.dispatchEvent(createMouseEvent('mousedown', 50))
    await w.vm.$nextTick()

    const onMouseMove = addListener.mock.calls.find(([type]) => type === 'mousemove')?.[1]
    const onMouseUp = addListener.mock.calls.find(([type]) => type === 'mouseup')?.[1]
    expect(onMouseMove).toBeTruthy()
    expect(onMouseUp).toBeTruthy()

    // Vue 在组件卸载后会忽略 emit，所以直接断言监听器已被移除
    w.unmount()
    expect(removeListener).toHaveBeenCalledWith('mousemove', onMouseMove)
    expect(removeListener).toHaveBeenCalledWith('mouseup', onMouseUp, true)
  })

  it('blurs only its own handle', () => {
    const w = mountInFrame()
    const other = doc.body.appendChild(doc.createElement('button'))
    const handle = w.get(HANDLE_SELECTOR).element

    ;(w.vm as any).focus()
    expect(doc.activeElement).toBe(handle)
    ;(w.vm as any).blur()
    expect(doc.activeElement).not.toBe(handle)

    other.focus()
    ;(w.vm as any).blur()
    expect(doc.activeElement).toBe(other)
  })

  it('blurs the focused element of that document when pressing the rail', () => {
    const w = mountInFrame({ defaultValue: 50 })
    const other = doc.body.appendChild(doc.createElement('button'))
    const onBlur = vi.fn()
    other.addEventListener('blur', onBlur)
    other.focus()

    w.element.dispatchEvent(createMouseEvent('mousedown', 20))
    expect(onBlur).toHaveBeenCalledTimes(1)
    expect(doc.activeElement).toBe(w.get(HANDLE_SELECTOR).element)
  })
})

// ref: react-component/slider#1120
describe('slider non-primary mouse buttons', () => {
  it.each([1, 2])('ignores mouse button %i on the rail, handle and track', async (button) => {
    wrapper = mount(Slider, {
      props: { range: { draggableTrack: true }, defaultValue: [20, 60] } as any,
      attachTo: document.body,
    })
    stubRect(wrapper.element)

    for (const selector of ['.vc-slider-rail', HANDLE_SELECTOR, '.vc-slider-track']) {
      const mouseDown = createMouseEvent('mousedown', 40, 0, { button, clientX: 40 })
      wrapper.get(selector).element.dispatchEvent(mouseDown)
      expect(mouseDown.defaultPrevented).toBe(false)
      await wrapper.vm.$nextTick()

      document.dispatchEvent(createMouseEvent('mousemove', 50))
      document.dispatchEvent(createMouseEvent('mouseup', 50, 0, { button }))
      await wrapper.vm.$nextTick()
    }

    expect(wrapper.emitted('beforeChange')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('changeComplete')).toBeUndefined()
  })
})

// ref: react-component/slider#1114
describe('slider inside a native draggable parent', () => {
  function mountInDraggable(props: Record<string, any>) {
    const parent = document.body.appendChild(document.createElement('div'))
    parent.draggable = true
    wrapper = mount(Slider, { props, attachTo: parent.appendChild(document.createElement('div')) })
    stubRect(wrapper.element)
    return parent
  }

  /** jsdom 不实现 DragEvent；原生拖拽接管后浏览器只派发 dragend，不再派发 mouseup */
  function nativeDrag(parent: Element) {
    parent.dispatchEvent(new Event('dragstart', { bubbles: true, cancelable: true }))
    parent.dispatchEvent(new Event('dragend', { bubbles: true }))
  }

  it('stops tracking the mouse when a native drag ends without mouseup', async () => {
    const parent = mountInDraggable({ range: { draggableTrack: true }, defaultValue: [0, 30] })
    const track = wrapper.get('.vc-slider-track').element

    track.dispatchEvent(createMouseEvent('mousedown', 10))
    await wrapper.vm.$nextTick()
    nativeDrag(parent)
    await wrapper.vm.$nextTick()

    document.dispatchEvent(createMouseEvent('mousemove', 40))
    document.dispatchEvent(createMouseEvent('mouseup', 40))
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('changeComplete')).toBeUndefined()

    track.dispatchEvent(createMouseEvent('mousedown', 10))
    await wrapper.vm.$nextTick()
    document.dispatchEvent(createMouseEvent('mousemove', 30))
    document.dispatchEvent(createMouseEvent('mouseup', 30))
    await wrapper.vm.$nextTick()
    // The dragend listener is gone once the drag is over
    nativeDrag(parent)
    expect(wrapper.emitted('changeComplete')).toEqual([[[20, 50]]])
  })

  it('hides the active handle when a native drag interrupts removal', async () => {
    const parent = mountInDraggable({
      range: { editable: true },
      defaultValue: [20, 60],
      activeHandleRender: ({ node }: any) => node,
    })
    const handle = wrapper.findAll<HTMLElement>(HANDLE_SELECTOR)[1].element

    handle.focus()
    handle.dispatchEvent(createMouseEvent('mousedown', 60))
    await wrapper.vm.$nextTick()
    document.dispatchEvent(createMouseEvent('mousemove', 60, 220))
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.vc-slider-handle')).toHaveLength(3)

    nativeDrag(parent)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.vc-slider-handle')).toHaveLength(1)
    expect(wrapper.emitted('changeComplete')).toBeUndefined()
  })

  it('removes the dragend listener when unmounted during a drag', async () => {
    mountInDraggable({ defaultValue: 50 })
    const addListener = vi.spyOn(document, 'addEventListener')
    const removeListener = vi.spyOn(document, 'removeEventListener')

    wrapper.get(HANDLE_SELECTOR).element.dispatchEvent(createMouseEvent('mousedown', 50))
    await wrapper.vm.$nextTick()
    const onDragEnd = addListener.mock.calls.find(([type]) => type === 'dragend')?.[1]
    expect(onDragEnd).toBeTruthy()

    wrapper.unmount()
    expect(removeListener).toHaveBeenCalledWith('dragend', onDragEnd, true)
  })
})
