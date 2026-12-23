import type { TooltipProps } from '../src'
import Trigger from '@v-c/trigger'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, onMounted, ref, shallowReactive, shallowRef } from 'vue'
import Tooltip, { placements, Popup } from '../src'
import { cleanup, fire, getPopup, mountTooltip, settle, shownText } from './utils'

const isVapor = !!(Tooltip as any).__vapor
/** Without the overflow, which flips them in jsdom, where nothing has a size. */
const fixedPlacements = { right: { points: ['cl', 'cr'] }, top: { points: ['bc', 'tc'] } }
const describedBy = (selector = '.target') => document.querySelector(selector)!.getAttribute('aria-describedby')

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('tooltip', () => {
  it('opens and closes by hover, after the delays', async () => {
    const onVisibleChange = vi.fn()
    const afterVisibleChange = vi.fn()
    const wrapper = mountTooltip(() => (
      <Tooltip overlay="tip" mouseEnterDelay={0.1} onVisibleChange={onVisibleChange} afterVisibleChange={afterVisibleChange}>
        <button class="target">target</button>
      </Tooltip>
    ))
    await settle()
    expect(getPopup()).toBeNull()

    fire(wrapper.find('.target'), 'mouseenter')
    await settle(50)
    expect(getPopup()).toBeNull()
    await settle(100)
    expect(shownText()).toBe('tip')
    expect(onVisibleChange.mock.calls).toEqual([[true]])
    expect(afterVisibleChange).toHaveBeenLastCalledWith(true)

    fire(wrapper.find('.target'), 'mouseleave')
    await settle(50)
    expect(shownText()).toBe('tip')
    await settle(100)
    expect(shownText()).toBeUndefined()
    expect(onVisibleChange.mock.calls).toEqual([[true], [false]])
    expect(afterVisibleChange).toHaveBeenLastCalledWith(false)
  })

  it('renders the popup', async () => {
    mountTooltip(() => (
      <Tooltip defaultVisible builtinPlacements={fixedPlacements} overlay="tip" arrowContent="arrow"><button class="target">target</button></Tooltip>
    ))
    await settle()
    const popup = getPopup()
    expect([...popup.classList]).toEqual(['vc-tooltip', 'vc-tooltip-placement-right'])
    expect(Array.from(popup.children, el => el.className)).toEqual(['vc-tooltip-arrow', 'vc-tooltip-container'])
    expect(popup.querySelector('.vc-tooltip-arrow')!.textContent).toBe('arrow')
    const container = popup.querySelector('.vc-tooltip-container')!
    expect(Array.from(container.attributes, attr => [attr.name, attr.value])).toEqual([
      ['id', 'test-id'],
      ['class', 'vc-tooltip-container'],
      ['role', 'tooltip'],
    ])
    expect(describedBy()).toBe('test-id')
    expect(document.querySelector('.target')!.outerHTML).toBe('<button class="target" aria-describedby="test-id">target</button>')
  })

  it('applies the class names and styles, and follows them', async () => {
    const state = shallowReactive<Partial<TooltipProps>>({
      prefixCls: 'my',
      classNames: { root: 'r', arrow: 'a', container: 'c' },
      styles: { root: { color: 'red' }, arrow: { color: 'green' }, container: { color: 'blue' } },
      zIndex: 7,
      builtinPlacements: fixedPlacements,
    })
    mountTooltip(() => <Tooltip visible overlay="tip" {...state}><b class="target" /></Tooltip>)
    await settle()
    const parts = () => ['.my', '.my-arrow', '.my-container'].map((selector) => {
      const { className, style } = document.querySelector<HTMLElement>(selector)!
      return [className, style.color]
    })
    expect(parts()).toEqual([
      ['my r my-placement-right', 'red'],
      ['my-arrow a', 'green'],
      ['my-container c', 'blue'],
    ])
    expect(getPopup('my').style.zIndex).toBe('7')

    Object.assign(state, {
      classNames: { container: 'c2' },
      styles: { root: { color: 'black' } },
      placement: 'top',
      showArrow: { className: 'own', style: { top: '1px' }, content: 'content' },
      arrowContent: 'ignored',
      zIndex: 8,
    })
    await settle()
    expect(parts()).toEqual([
      ['my my-placement-top', 'black'],
      ['my-arrow own', ''],
      ['my-container c2', ''],
    ])
    expect(getPopup('my').style.zIndex).toBe('8')
    expect(document.querySelector('.my-arrow')!.textContent).toBe('content')

    state.showArrow = false
    await settle()
    expect(document.querySelector('.my-arrow')).toBeNull()
  })

  it('can be controlled', async () => {
    const onVisibleChange = vi.fn()
    const visible = ref<boolean | undefined>(false)
    const wrapper = mountTooltip(() => (
      <Tooltip trigger="click" visible={visible.value} overlay="tip" onVisibleChange={onVisibleChange}>
        <button class="target">target</button>
      </Tooltip>
    ))
    fire(wrapper.find('.target'), 'click')
    await settle()
    expect(onVisibleChange.mock.calls).toEqual([[true]])
    expect(shownText()).toBeUndefined()

    visible.value = true
    await settle()
    expect(shownText()).toBe('tip')

    // Goes on from there on its own
    visible.value = undefined
    await settle()
    expect(shownText()).toBe('tip')
    fire(wrapper.find('.target'), 'click')
    await settle()
    expect(shownText()).toBeUndefined()
  })

  it('uses the given actions', async () => {
    const trigger = ref<any>(['click'])
    const wrapper = mountTooltip(() => (
      <Tooltip trigger={trigger.value} overlay="tip"><button class="target">target</button></Tooltip>
    ))
    fire(wrapper.find('.target'), 'mouseenter')
    fire(wrapper.find('.target'), 'focus')
    await settle()
    expect(shownText()).toBeUndefined()
    fire(wrapper.find('.target'), 'click')
    await settle()
    expect(shownText()).toBe('tip')
    fire(wrapper.find('.target'), 'click')
    await settle()

    trigger.value = 'hover'
    await settle()
    fire(wrapper.find('.target'), 'click')
    await settle()
    expect(shownText()).toBeUndefined()
    fire(wrapper.find('.target'), 'mouseenter')
    await settle()
    expect(shownText()).toBe('tip')
  })

  it('renders each kind of overlay, and changes between them', async () => {
    const Tip = defineComponent(() => () => <i>component</i>)
    const overlay = shallowRef<any>('text')
    mountTooltip(() => <Tooltip visible overlay={overlay.value}><b class="target" /></Tooltip>)
    await settle()
    const html = () => document.querySelector('.vc-tooltip-container')!.innerHTML.replace(/<!--.*?-->/g, '')
    expect(html()).toBe('text')
    for (const [value, expected] of [
      [() => 'function', 'function'],
      [<b>vnode</b>, '<b>vnode</b>'],
      [() => <Tip />, '<i>component</i>'],
      [0, '0'],
      [['a', <u>1</u>], 'a<u>1</u>'],
      ['', ''],
      [null, ''],
      [<Tip />, '<i>component</i>'],
      ['text', 'text'],
    ]) {
      overlay.value = value
      await settle()
      expect(html()).toBe(expected)
    }
  })

  it('updates the overlay and keeps its state', async () => {
    const onSetup = vi.fn()
    const Tip = defineComponent({
      props: { text: String },
      setup(props) {
        onSetup()
        return () => <i>{props.text}</i>
      },
    })
    const text = ref('one')
    mountTooltip(() => <Tooltip visible overlay={<Tip text={text.value} />}><b class="target" /></Tooltip>)
    await settle()
    const container = document.querySelector('.vc-tooltip-container')
    text.value = 'two'
    await settle()
    expect(shownText()).toBe('two')
    expect(onSetup).toHaveBeenCalledTimes(1)
    expect(document.querySelector('.vc-tooltip-container')).toBe(container)
  })

  // In Vapor what an overlay reads has to be reactive
  it.skipIf(isVapor)('calls an overlay function again when the parent renders', async () => {
    const count = ref(0)
    let text = 'one'
    const overlay = () => text
    mountTooltip(() => <Tooltip visible overlay={overlay}><b class="target">{count.value}</b></Tooltip>)
    await settle()
    expect(shownText()).toBe('one')
    text = 'two'
    count.value++
    await settle()
    expect(shownText()).toBe('two')
  })

  it('renders an overlay slot in place of the prop', async () => {
    const text = ref('slot')
    mountTooltip(() => (
      <Tooltip visible overlay="prop">
        {{ default: () => <b class="target" />, overlay: () => <i>{text.value}</i> }}
      </Tooltip>
    ))
    await settle()
    expect(shownText()).toBe('slot')
    expect(describedBy()).toBe('test-id')
    text.value = 'new'
    await settle()
    expect(shownText()).toBe('new')
  })

  it('passes the open state to the slot', async () => {
    const visible = ref(false)
    mountTooltip(() => (
      <Tooltip visible={visible.value} overlay="tip">
        {{ default: ({ open }: any) => <b class="target">{String(open)}</b> }}
      </Tooltip>
    ))
    await settle()
    expect(document.querySelector('.target')!.textContent).toBe('false')
    visible.value = true
    await settle()
    expect(document.querySelector('.target')!.textContent).toBe('true')
  })

  it('exposes the elements and forceAlign', async () => {
    const onPopupAlign = vi.fn()
    const tooltip = ref()
    mountTooltip(() => <Tooltip ref={tooltip} visible overlay="tip" onPopupAlign={onPopupAlign}><b class="target" /></Tooltip>)
    expect(tooltip.value.nativeElement).toBe(document.querySelector('.target'))
    await settle()
    expect(tooltip.value.popupElement).toBe(getPopup())
    onPopupAlign.mockClear()
    tooltip.value.forceAlign()
    await settle()
    expect(onPopupAlign).toHaveBeenCalled()
  })

  it('renders where it is told to, and before it opens', async () => {
    const visible = ref(false)
    const getTooltipContainer = vi.fn((node: HTMLElement) => node.parentElement!)
    mountTooltip(() => (
      <div class="box">
        <Tooltip visible={visible.value} forceRender overlay="tip" getTooltipContainer={getTooltipContainer}><b class="target" /></Tooltip>
      </div>
    ))
    await settle()
    expect(shownText()).toBeUndefined()
    expect(getPopup().textContent).toBe('tip')
    visible.value = true
    await settle()
    expect(shownText()).toBe('tip')
    expect(getPopup().closest('.box')).toBeTruthy()
    expect(getTooltipContainer).toHaveBeenCalledWith(document.querySelector('.target'))
  })

  it.each([true, false])('destroys the popup once it is hidden: %s', async (destroyOnHidden) => {
    const visible = ref(true)
    mountTooltip(() => <Tooltip visible={visible.value} destroyOnHidden={destroyOnHidden} overlay="tip"><b class="target" /></Tooltip>)
    await settle()
    visible.value = false
    await settle()
    expect(shownText()).toBeUndefined()
    expect(!getPopup()).toBe(destroyOnHidden)
  })

  it('has a placement for each position', () => {
    expect(Object.keys(placements)).toHaveLength(12)
    expect(placements.bottomLeft).toMatchObject({ points: ['tl', 'bl'], offset: [0, 4] })
  })
})

describe('tooltip child', () => {
  it('is described by the tooltip while that is open, with its own description first', async () => {
    const state = shallowReactive<any>({ visible: true, own: 'own', tag: 'b', overlay: 'tip' })
    mountTooltip(() => (
      <Tooltip id="tip-id" visible={state.visible} overlay={state.overlay}>
        <state.tag class="target" aria-describedby={state.own} />
      </Tooltip>
    ))
    await nextTick()
    expect(describedBy()).toBe('own tip-id')
    await settle()
    expect(describedBy()).toBe('own tip-id')

    state.tag = 'i'
    await settle()
    expect(document.querySelector('.target')!.tagName).toBe('I')
    expect(describedBy()).toBe('own tip-id')
    state.visible = false
    await settle()
    expect(describedBy()).toBe('own')
    state.visible = true
    await settle()
    expect(describedBy()).toBe('own tip-id')
    state.overlay = undefined
    await settle()
    expect(describedBy()).toBe('own')
  })

  it('has no description of its own', async () => {
    const visible = ref(false)
    mountTooltip(() => <Tooltip visible={visible.value} overlay="tip"><b class="target" /></Tooltip>)
    expect(describedBy()).toBeNull()
    visible.value = true
    await settle()
    expect(describedBy()).toBe('test-id')
    visible.value = false
    await settle()
    expect(describedBy()).toBeNull()
  })

  it('can be a component, which gets the description and the listeners', async () => {
    const Field = defineComponent({
      inheritAttrs: false,
      setup: (_, { attrs }) => () => <label class="target"><input {...attrs} /></label>,
    })
    mountTooltip(() => <Tooltip overlay="tip"><Field /></Tooltip>)
    fire(document.querySelector('input')!, 'mouseenter')
    await settle()
    expect(shownText()).toBe('tip')
    expect(describedBy('input')).toBe('test-id')
    expect(describedBy()).toBeNull()
  })

  it('keeps its listeners, and gets those of the tooltip', async () => {
    const calls: string[] = []
    mountTooltip(() => (
      <Tooltip overlay="tip" trigger="click" {...{ onClick: () => calls.push('tooltip'), class: 'not-used', title: 'not-used' }}>
        <button class="target" onClick={() => calls.push('child')} />
      </Tooltip>
    ))
    // Vue ignores an event that is as old as the listener
    await settle()
    fire(document.querySelector('.target')!, 'click')
    await settle()
    expect(calls).toEqual(['child', 'tooltip'])
    expect(shownText()).toBe('tip')
    expect(document.querySelector('.target')!.outerHTML).toBe('<button class="target" aria-describedby="test-id"></button>')
  })

  it('can be shared with other triggers', async () => {
    mountTooltip(() => (
      <Trigger action="click" popup="menu">
        <Tooltip overlay="outer" prefixCls="outer">
          <Tooltip overlay="inner" prefixCls="inner">
            <button class="target" />
          </Tooltip>
        </Tooltip>
      </Trigger>
    ))
    await settle()
    fire(document.querySelector('.target')!, 'mouseenter')
    await settle()
    expect(shownText('outer')).toBe('outer')
    expect(shownText('inner')).toBe('inner')
    fire(document.querySelector('.target')!, 'click')
    await settle()
    expect(document.querySelector('.vc-trigger-popup')!.textContent).toBe('menu')
  })

  it('is mounted again with another key', async () => {
    const onChildMounted = vi.fn()
    const Child = defineComponent(() => {
      onMounted(onChildMounted)
      return () => <b class="target" />
    })
    const key = ref(1)
    mountTooltip(() => <Tooltip overlay="tip"><Child key={key.value} /></Tooltip>)
    expect(onChildMounted).toHaveBeenCalledTimes(1)
    key.value = 2
    await settle()
    expect(onChildMounted).toHaveBeenCalledTimes(2)
  })

  it('moves with the tooltip after it was replaced', async () => {
    const state = shallowReactive({ tag: 'b', keys: ['x', 'y'] })
    const wrapper = mountTooltip(() => (
      <div>{state.keys.map(key => <Tooltip key={key} overlay="tip"><state.tag>{key}</state.tag></Tooltip>)}</div>
    ))
    state.tag = 'i'
    await settle()
    state.keys = ['y', 'x']
    await settle()
    expect(wrapper.element.innerHTML.replace(/<!--.*?-->/g, '')).toBe('<i>y</i><i>x</i>')
  })

  it.each([
    ['text', () => 'text', 'text'],
    ['nothing', () => null, ''],
  ])('may be %s', async (_, child, expected) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountTooltip(() => <div><Tooltip visible overlay="tip">{child()}</Tooltip></div>)
    await settle()
    expect(wrapper.element.textContent).toBe(expected)
    expect(getPopup()).toBeNull()
    warn.mockRestore()
  })

  it('updates with the parent', async () => {
    const count = ref(0)
    mountTooltip(() => <Tooltip overlay="tip"><b class="target">{count.value}</b></Tooltip>)
    count.value++
    await nextTick()
    expect(document.querySelector('.target')!.textContent).toBe('1')
  })
})

describe('tooltip Popup', () => {
  it('renders on its own, with attributes', async () => {
    const state = shallowReactive<any>({ 'id': 'x', 'className': 'own', 'classNames': { container: 'c' }, 'style': { top: '1px' }, 'styles': { container: { top: '2px', left: '2px' } }, 'data-a': 'a', 'title': 't' })
    const wrapper = mount(() => <Popup prefixCls="p" {...state}>content</Popup>)
    expect(Array.from(wrapper.element.attributes, (attr: Attr) => [attr.name, attr.value])).toEqual([
      ['id', 'x'],
      ['class', 'p-container c own'],
      ['style', 'top: 1px; left: 2px;'],
      ['role', 'tooltip'],
      ['data-a', 'a'],
      ['title', 't'],
    ])
    expect(wrapper.text()).toBe('content')
    delete state['data-a']
    state.role = 'note'
    state.class = 'extra'
    await nextTick()
    expect(wrapper.element.hasAttribute('data-a')).toBe(false)
    expect(wrapper.element.getAttribute('role')).toBe('note')
    expect(wrapper.element.className).toBe('p-container c own extra')
    wrapper.unmount()
  })
})
