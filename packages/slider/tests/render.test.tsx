import type { SliderRef } from '../src'
import KeyCode from '@v-c/util/dist/KeyCode'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, defineComponent, nextTick, ref } from 'vue'
import Slider, { UnstableProvider } from '../src'

const HANDLE = '[role="slider"]'
const isVapor = !!(Slider as any).__vapor

function key(el: Element, keyCode: number, type = 'keydown') {
  el.dispatchEvent(new KeyboardEvent(type, { bubbles: true, cancelable: true, keyCode }))
  return nextTick()
}

function mouse(target: EventTarget, type: string, x: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x })
  Object.defineProperties(event, { pageX: { value: x }, pageY: { value: 0 } })
  target.dispatchEvent(event)
  return nextTick()
}

function stubRect() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockReturnValue({ left: 0, top: 0, right: 100, bottom: 10, width: 100, height: 10 } as DOMRect)
}

describe('slider rendering', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('puts attributes, class and style on the root', async () => {
    const attrs = ref<Record<string, any>>({ 'class': 'custom', 'data-a': '1' })
    const vertical = ref(false)
    const wrapper = mount(() => (
      <Slider {...attrs.value} id="id" className="name" prefixCls="s" style={{ width: '10px' }} vertical={vertical.value} marks={{ 0: '0' }} />
    ))
    const root = () => wrapper.find('#id')
    expect(root().classes()).toEqual(expect.arrayContaining(['s', 'name', 'custom', 's-horizontal', 's-with-marks']))
    expect(root().attributes('data-a')).toBe('1')
    expect(root().attributes('style')).toBe('width: 10px;')

    attrs.value = { 'data-b': '2' }
    vertical.value = true
    await nextTick()
    expect(root().classes()).toEqual(['s', 'name', 's-vertical', 's-with-marks'])
    expect(root().attributes('data-a')).toBeUndefined()
    expect(root().attributes('data-b')).toBe('2')
    expect(wrapper.find<HTMLElement>(HANDLE).element.style.bottom).toBe('0%')
  })

  it('exposes focus and blur', async () => {
    const slider = ref<SliderRef>()
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const wrapper = mount(() => <Slider ref={slider} onFocus={onFocus} onBlur={onBlur} />, { attachTo: document.body })
    slider.value!.focus()
    expect(document.activeElement).toBe(wrapper.find(HANDLE).element)
    expect(onFocus).toHaveBeenCalledTimes(1)
    slider.value!.blur()
    expect(document.activeElement).toBe(document.body)
    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  it('renders the mark slot, and labels that are text, numbers or nodes', async () => {
    const custom = ref(false)
    const slots = () => custom.value ? { mark: ({ point, label }: any) => point === 50 ? <b>{label}</b> : null } : {}
    const wrapper = mount(() => (
      <Slider marks={{ 0: 0, 20: false, 50: 'half', 100: { label: <i>end</i>, style: { color: 'red' } } }} v-slots={slots()} />
    ))
    const texts = () => wrapper.findAll('.vc-slider-mark-text')
    expect(texts().map(text => text.text())).toEqual(['0', 'half', 'end'])
    expect(texts()[2]!.find('i').exists()).toBe(true)
    expect(wrapper.findAll('.vc-slider-dot')).toHaveLength(3)

    custom.value = true
    await nextTick()
    // Nothing from the slot means nothing, not the label
    expect(texts().map(text => text.text())).toEqual(['', 'half', ''])
    expect(texts()[1]!.find('b').exists()).toBe(true)
  })

  it('updates dots, marks and tracks with the value', async () => {
    const value = ref([20, 40])
    const wrapper = mount(() => (
      <Slider
        range
        value={value.value}
        dots
        step={20}
        marks={{ 20: 'a', 60: 'b' }}
        activeDotStyle={(dot: number) => ({ width: `${dot}px` })}
        classNames={{ tracks: 'all' }}
      />
    ))
    const active = (part: string) => wrapper.findAll<HTMLElement>(`.vc-slider-${part}`).map(el => el.classes().includes(`vc-slider-${part}-active`))
    expect(active('dot')).toEqual([true, false, false, true, false, false])
    expect(active('mark-text')).toEqual([true, false])
    expect(wrapper.find<HTMLElement>('.vc-slider-dot').element.style.width).toBe('20px')
    expect(wrapper.find('.vc-slider-track').attributes('style')).toBe('left: 20%; width: 20%;')

    value.value = [40, 60, 100]
    await nextTick()
    expect(active('dot')).toEqual([false, true, false, true, true, true])
    expect(active('mark-text')).toEqual([false, true])
    expect(wrapper.find<HTMLElement>('.vc-slider-dot').element.style.width).toBe('')
    expect(wrapper.findAll('.vc-slider-track').map(track => track.attributes('style'))).toEqual(['left: 40%; width: 20%;', 'left: 60%; width: 40%;'])
    expect(wrapper.find('.vc-slider-tracks').attributes('style')).toBe('left: 40%; width: 60%;')
    expect(wrapper.findAll(HANDLE)).toHaveLength(3)
  })

  it('drags the track', async () => {
    stubRect()
    const onChange = vi.fn()
    const wrapper = mount(() => <Slider range={{ draggableTrack: true }} defaultValue={[20, 40]} onChange={onChange} />)
    await mouse(wrapper.find('.vc-slider-track').element, 'mousedown', 30)
    await mouse(document, 'mousemove', 40)
    expect(onChange).toHaveBeenLastCalledWith([30, 50])
    await mouse(document, 'mouseup', 40)
  })

  it('reports drags to the context of UnstableProvider', async () => {
    stubRect()
    const onDragStart = vi.fn()
    const onDragChange = vi.fn()
    const wrapper = mount(() => (
      <UnstableProvider value={{ onDragStart, onDragChange }}>
        <Slider defaultValue={20} />
      </UnstableProvider>
    ))
    await mouse(wrapper.find(HANDLE).element, 'mousedown', 20)
    await mouse(document, 'mousemove', 30)
    await mouse(document, 'mouseup', 30)
    expect(onDragStart).toHaveBeenCalledWith({ rawValues: [20], draggingIndex: 0, draggingValue: 20 })
    expect(onDragChange).toHaveBeenLastCalledWith({ rawValues: [30], deleteIndex: -1, draggingIndex: 0, draggingValue: 30 })
  })

  it('passes the state of each handle to handleRender and shows its result', async () => {
    const calls: any[] = []
    const handleRender = ({ node, ...info }: any) => {
      calls.push(info)
      return [node, <i class="tip">{info.value}</i>]
    }
    const wrapper = mount(() => <Slider range defaultValue={[20, 40]} handleRender={handleRender} />, { attachTo: document.body })
    expect(calls).toEqual([
      { index: 0, prefixCls: 'vc-slider', value: 20, dragging: false, draggingDelete: false },
      { index: 1, prefixCls: 'vc-slider', value: 40, dragging: false, draggingDelete: false },
    ])
    expect(wrapper.findAll('.tip').map(tip => tip.text())).toEqual(['20', '40'])
    expect(wrapper.findAll(HANDLE).map(handle => handle.attributes('aria-valuenow'))).toEqual(['20', '40'])

    const focused = () => document.activeElement?.getAttribute('aria-valuenow')
    wrapper.find<HTMLElement>(HANDLE).element.focus()
    await key(document.activeElement!, KeyCode.RIGHT)
    expect(wrapper.findAll('.tip').map(tip => tip.text())).toEqual(['21', '40'])
    expect(focused()).toBe('21')
    await key(document.activeElement!, KeyCode.RIGHT)
    expect(focused()).toBe('22')
  })

  it('shows text and nothing from handleRender', async () => {
    const content = ref<any>('text')
    const wrapper = mount(() => <Slider handleRender={() => content.value} />)
    expect(wrapper.text()).toBe('text')
    content.value = null
    await nextTick()
    expect(wrapper.text()).toBe('')
    expect(wrapper.find(HANDLE).exists()).toBe(false)
  })

  it('adds and removes handleRender', async () => {
    const custom = ref(false)
    const wrapper = mount(() => (
      <Slider defaultValue={5} handleRender={custom.value ? ({ node }: any) => [<b>x</b>, node] : undefined} />
    ), { attachTo: document.body })
    for (const next of [true, false, true]) {
      custom.value = next
      await nextTick()
      expect(wrapper.find('b').exists()).toBe(next)
      expect(wrapper.findAll(HANDLE)).toHaveLength(1)
    }
    await key(wrapper.find(HANDLE).element, KeyCode.RIGHT)
    expect(wrapper.find(HANDLE).attributes('aria-valuenow')).toBe('6')
  })

  it('renders activeHandleRender for the handle in use', async () => {
    stubRect()
    const activeHandleRender = ({ node, index, value, dragging }: any) => [
      <i class="active-tip">{`${index} ${value} ${dragging}`}</i>,
      node,
    ]
    const wrapper = mount(() => <Slider range={{ editable: true }} defaultValue={[20, 40]} activeHandleRender={activeHandleRender} />, { attachTo: document.body })
    expect(wrapper.find('.active-tip').exists()).toBe(false)

    await wrapper.findAll(HANDLE)[1]!.trigger('mouseenter')
    expect(wrapper.find('.active-tip').text()).toBe('null 40 false')
    // The node is no real handle
    expect(wrapper.findAll(HANDLE)).toHaveLength(2)
    expect(wrapper.findAll('.vc-slider-handle')).toHaveLength(3)

    await mouse(wrapper.findAll(HANDLE)[1]!.element, 'mousedown', 40)
    await mouse(document, 'mousemove', 50)
    expect(wrapper.find('.active-tip').text()).toBe('null 50 true')
    await mouse(document, 'mouseup', 50)

    await key(wrapper.findAll(HANDLE)[1]!.element, KeyCode.DELETE)
    expect(wrapper.findAll(HANDLE)).toHaveLength(1)
  })

  // In Vapor the default node is no vnode, so there is nothing to clone or to read
  describe.skipIf(isVapor)('default node in the Virtual DOM', () => {
    it('is a vnode of the element, with its props', () => {
      const nodes: any[] = []
      mount(() => (
        <Slider
          defaultValue={20}
          styles={{ handle: { color: 'red' } }}
          classNames={{ handle: 'custom' }}
          handleRender={({ node }: any) => {
            nodes.push(node)
            return node
          }}
        />
      ))
      expect(nodes[0].type).toBe('div')
      expect(nodes[0].props).toMatchObject({
        'class': 'vc-slider-handle custom',
        'style': { left: '20%', color: 'red' },
        'role': 'slider',
        'tabindex': 0,
        'aria-valuenow': 20,
      })
      expect(nodes[0].props.onKeydown).toBeTypeOf('function')
      expect(nodes[0].props.onFocus).toBeTypeOf('function')
    })

    it('works once it is cloned with more props and wrapped', async () => {
      const calls: string[] = []
      const onChange = vi.fn()
      const slider = ref<SliderRef>()
      const Wrapper = defineComponent({
        setup: (_, { slots }) => () => <span class="wrapper">{slots.default?.()}</span>,
      })
      const handleRender = ({ node, index }: any) => (
        <Wrapper key={index}>
          {cloneVNode(node, {
            class: 'cloned',
            style: { ...node.props.style, background: 'red' },
            onFocus: () => calls.push('focus'),
            onKeydown: () => calls.push('keydown'),
          })}
        </Wrapper>
      )
      const wrapper = mount(() => (
        <Slider ref={slider} defaultValue={20} handleRender={handleRender} onFocus={() => calls.push('own focus')} onChange={onChange} />
      ), { attachTo: document.body })
      const handle = wrapper.find<HTMLElement>('.wrapper > .vc-slider-handle.cloned').element
      expect(handle.style.left).toBe('20%')
      expect(handle.style.background).toBe('red')

      slider.value!.focus()
      expect(document.activeElement).toBe(handle)
      expect(calls).toEqual(['own focus', 'focus'])
      await key(handle, KeyCode.RIGHT)
      expect(calls.at(-1)).toBe('keydown')
      expect(onChange).toHaveBeenCalledWith(21)
      expect(wrapper.find('.cloned').element).toBe(handle)
      expect(handle.getAttribute('aria-valuenow')).toBe('21')
    })

    it('gives the root of handleRender the blur listener and the style, and keeps its key', async () => {
      const onBlur = vi.fn()
      const id = ref(1)
      const wrapper = mount(() => (
        <Slider
          defaultValue={20}
          onBlur={onBlur}
          handleStyle={{ color: 'red' }}
          handleRender={({ node }: any) => <section key={id.value}>{node}</section>}
        />
      ), { attachTo: document.body })
      const section = wrapper.find<HTMLElement>('section').element
      expect(section.style.color).toBe('red')
      section.dispatchEvent(new FocusEvent('blur'))
      expect(onBlur).toHaveBeenCalledTimes(1)

      id.value = 2
      await nextTick()
      expect(wrapper.find('section').element).not.toBe(section)
    })
  })
})
