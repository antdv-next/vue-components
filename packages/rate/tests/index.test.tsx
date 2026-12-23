/** @vitest-environment jsdom */

import createNode from '@v-c/util/dist/createNode'
import KeyCode from '@v-c/util/dist/KeyCode'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, defineComponent, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import Rate from '../src'
import { fireKey, fireMouse, getLevels, getStars, mockLayout } from './util'
import Wrap from './Wrap.vue'

const isVapor = !!(Rate as any).__vapor

let wrapper: ReturnType<typeof mount>

function render(props: Record<string, any> = {}) {
  const state = reactive<Record<string, any>>(props)
  const rate = ref()
  wrapper = mount(defineComponent(() => () => <Rate ref={rate} {...state} />), { attachTo: document.body })
  const root = document.querySelector<HTMLElement>('ul')!
  const click = (index: number, pageX?: number) => fireMouse('click', getStars(root)[index].firstElementChild!, pageX)
  const hover = (index: number, pageX?: number) => fireMouse('mousemove', getStars(root)[index].firstElementChild!, pageX)
  return { state, rate, root, click, hover }
}

afterEach(() => {
  wrapper.unmount()
  vi.restoreAllMocks()
})

const getAttributes = (element: Element) => Object.fromEntries(Array.from(element.attributes, ({ name, value }) => [name, value]))

describe('rate', () => {
  describe('rendering', () => {
    it('renders the stars', () => {
      const { root } = render({ count: 2, defaultValue: 1 })
      expect(getAttributes(root)).toEqual({ class: 'vc-rate', tabindex: '0' })
      expect(getAttributes(root.children[0])).toEqual({ class: 'vc-rate-star vc-rate-star-full' })
      expect(getAttributes(root.children[1])).toEqual({ class: 'vc-rate-star vc-rate-star-zero' })
      expect(Array.from(root.querySelectorAll('li > div'), getAttributes)).toEqual([
        { 'role': 'radio', 'aria-checked': 'true', 'aria-posinset': '1', 'aria-setsize': '2', 'tabindex': '0' },
        { 'role': 'radio', 'aria-checked': 'false', 'aria-posinset': '2', 'aria-setsize': '2', 'tabindex': '0' },
      ])
      expect(Array.from(root.querySelectorAll('li > div > div'), el => [el.className, el.textContent])).toEqual([
        ['vc-rate-star-first', '★'],
        ['vc-rate-star-second', '★'],
        ['vc-rate-star-first', '★'],
        ['vc-rate-star-second', '★'],
      ])
    })

    // The template of a Vapor component holds the static attributes, which come first
    it.skipIf(isVapor)('keeps the order of the attributes', () => {
      const { root } = render({ 'count': 1, 'id': 'i', 'class': 'mine', 'style': { color: 'red' }, 'data-x': '1', 'tabIndex': 3 })
      expect(root.outerHTML.replace(/<!--.*?-->/g, '')).toBe(
        '<ul id="i" class="vc-rate mine" style="color: red;" tabindex="3" data-x="1">'
        + '<li class="vc-rate-star vc-rate-star-zero"><div role="radio" aria-checked="false" aria-posinset="1" aria-setsize="1" tabindex="0">'
        + '<div class="vc-rate-star-first">★</div><div class="vc-rate-star-second">★</div></div></li></ul>',
      )
    })

    it('passes attributes on, but no other ones', async () => {
      const { root, state } = render({ 'id': 'i', 'class': ['mine', { yes: true }], 'style': 'color: red', 'data-x': '1', 'aria-label': 'rate', 'title': 't', 'foo': 'bar' })
      expect(getAttributes(root)).toEqual({ 'id': 'i', 'class': 'vc-rate mine yes', 'style': 'color: red;', 'tabindex': '0', 'data-x': '1', 'aria-label': 'rate', 'title': 't' })
      Object.assign(state, { 'class': 'other', 'style': undefined, 'data-x': undefined, 'aria-label': 'new', 'id': undefined, 'tabIndex': '2' })
      await nextTick()
      const { style, ...attributes } = getAttributes(root)
      expect(style ?? '').toBe('')
      expect(attributes).toEqual({ 'class': 'vc-rate other', 'tabindex': '2', 'aria-label': 'new', 'title': 't' })
    })

    it('updates with its props', async () => {
      const { root, state } = render({ count: 3, value: 1 })
      const [first] = getStars(root)
      expect(getLevels(root)).toBe('1 0 0')
      Object.assign(state, { count: 4, value: 2.5, allowHalf: true, direction: 'rtl', prefixCls: 'vc-rate' })
      await nextTick()
      expect(getLevels(root)).toBe('1 1 .5 0')
      expect(getStars(root)[0]).toBe(first)
      expect(getStars(root)[2].className).toBe('vc-rate-star vc-rate-star-half vc-rate-star-active')
      expect(root.className).toBe('vc-rate vc-rate-rtl')
      Object.assign(state, { allowHalf: false, count: 2, direction: 'ltr', prefixCls: 'own' })
      await nextTick()
      expect(root.className).toBe('own')
      expect(Array.from(root.children, li => li.className)).toEqual(['own-star own-star-full', 'own-star own-star-full'])
      expect(root.querySelector('.own-star-first')).toBeTruthy()
      expect(root.querySelector('[role]')!.getAttribute('aria-setsize')).toBe('2')
    })

    it('renders no stars for a count of 0', () => {
      expect(render({ count: 0 }).root.children).toHaveLength(0)
    })
  })

  describe('value', () => {
    it('keeps its own', async () => {
      const onChange = vi.fn()
      const { root, click } = render({ defaultValue: 1, onChange })
      expect(getLevels(root)).toBe('1 0 0 0 0')
      await click(2)
      expect(getLevels(root)).toBe('1 1 1 0 0')
      expect(root.querySelectorAll('[aria-checked=true]')).toHaveLength(3)
      expect(onChange.mock.calls).toEqual([[3]])
    })

    it('is controlled by `value`', async () => {
      const onChange = vi.fn()
      const { root, state, click } = render({ value: 1, defaultValue: 4, onChange })
      await click(2)
      expect(onChange.mock.calls).toEqual([[3]])
      expect(getLevels(root)).toBe('1 0 0 0 0')
      state.value = 5
      await nextTick()
      expect(getLevels(root)).toBe('1 1 1 1 1')
      state.value = undefined
      await nextTick()
      expect(getLevels(root)).toBe('0 0 0 0 0')
      await click(1)
      expect(getLevels(root)).toBe('1 1 0 0 0')
    })

    it('is cleared by the same star, unless not allowed', async () => {
      const onChange = vi.fn()
      const { root, state, click, hover } = render({ defaultValue: 2, onChange })
      await click(1)
      expect(onChange).toHaveBeenLastCalledWith(0)
      // Stays empty while the mouse is still over the star
      await hover(1)
      expect(getLevels(root)).toBe('0 0 0 0 0')
      await hover(2)
      expect(getLevels(root)).toBe('1 1 1 0 0')
      await hover(1)
      expect(getLevels(root)).toBe('1 1 0 0 0')

      state.allowClear = false
      await click(1)
      await click(1)
      expect(onChange).toHaveBeenLastCalledWith(2)
      expect(getLevels(root)).toBe('1 1 0 0 0')
    })

    it.each([
      ['ltr', 45, 2.5],
      ['ltr', 55, 3],
      ['rtl', 45, 3],
      ['rtl', 55, 2.5],
    ] as const)('has halves in %s: %i', async (direction, pageX, expected) => {
      const onChange = vi.fn()
      const { root, click } = render({ allowHalf: true, direction, onChange })
      mockLayout(root, direction)
      await click(2, pageX)
      expect(onChange.mock.calls).toEqual([[expected]])
      expect(getLevels(root)).toBe(expected === 3 ? '1 1 1 0 0' : '1 1 .5 0 0')
    })

    it('ignores halves without allowHalf', async () => {
      const onChange = vi.fn()
      const { root, click } = render({ onChange })
      mockLayout(root)
      await click(2, 41)
      expect(onChange).toHaveBeenCalledWith(3)
    })
  })

  describe('hover', () => {
    it('shows the hovered value until the mouse leaves', async () => {
      const onHoverChange = vi.fn()
      const onMouseLeave = vi.fn()
      const { root, hover } = render({ defaultValue: 1, allowHalf: true, onHoverChange, onMouseLeave })
      mockLayout(root)
      await hover(3, 65)
      expect(getLevels(root)).toBe('1 1 1 .5 0')
      await hover(3, 75)
      expect(getLevels(root)).toBe('1 1 1 1 0')
      expect(onHoverChange.mock.calls).toEqual([[3.5], [4]])
      const event = await fireMouse('mouseleave', root)
      expect(getLevels(root)).toBe('1 0 0 0 0')
      expect(onHoverChange).toHaveBeenLastCalledWith(undefined)
      expect(onMouseLeave.mock.calls).toEqual([[event]])
    })

    it('ends with a click', async () => {
      const onHoverChange = vi.fn()
      const onMouseLeave = vi.fn()
      const { root, hover, click } = render({ value: 1, onHoverChange, onMouseLeave })
      await hover(2)
      await click(2)
      expect(getLevels(root)).toBe('1 0 0 0 0')
      expect(onHoverChange.mock.calls).toEqual([[3], [undefined]])
      expect(onMouseLeave).not.toHaveBeenCalled()
    })
  })

  describe('keyboard', () => {
    it.each([
      ['ltr', false, KeyCode.RIGHT, 3],
      ['ltr', false, KeyCode.LEFT, 1],
      ['ltr', true, KeyCode.RIGHT, 2.5],
      ['ltr', true, KeyCode.LEFT, 1.5],
      ['rtl', false, KeyCode.RIGHT, 1],
      ['rtl', false, KeyCode.LEFT, 3],
      ['rtl', true, KeyCode.RIGHT, 1.5],
      ['rtl', true, KeyCode.LEFT, 2.5],
    ])('changes the value in %s, allowHalf %s, key %i', async (direction, allowHalf, keyCode, expected) => {
      const onChange = vi.fn()
      const onKeyDown = vi.fn()
      const { root } = render({ defaultValue: 2, direction, allowHalf, onChange, onKeyDown })
      const event = await fireKey(root, keyCode)
      expect(event.defaultPrevented).toBe(true)
      expect(onChange.mock.calls).toEqual([[expected]])
      expect(onKeyDown.mock.calls).toEqual([[event]])
    })

    it('stays between 0 and count', async () => {
      const onChange = vi.fn()
      const { root, state } = render({ defaultValue: 1, count: 1, onChange })
      expect((await fireKey(root, KeyCode.RIGHT)).defaultPrevented).toBe(false)
      await fireKey(root, KeyCode.LEFT)
      expect(onChange.mock.calls).toEqual([[0]])
      await fireKey(root, KeyCode.LEFT)
      await fireKey(root, KeyCode.UP)
      expect(onChange).toHaveBeenCalledTimes(1)
      state.direction = 'rtl'
      await nextTick()
      await fireKey(root, KeyCode.RIGHT)
      expect(onChange).toHaveBeenCalledTimes(1)
      await fireKey(root, KeyCode.LEFT)
      expect(onChange).toHaveBeenLastCalledWith(1)
      await fireKey(root, KeyCode.LEFT)
      expect(onChange).toHaveBeenCalledTimes(2)
    })

    it('selects a star with Enter', async () => {
      const onChange = vi.fn()
      const { root } = render({ allowHalf: true, onChange })
      mockLayout(root)
      const star = getStars(root)[2].firstElementChild!
      await fireKey(star, KeyCode.ENTER)
      expect(onChange.mock.calls).toEqual([[3]])
      await fireKey(star, KeyCode.ENTER)
      expect(onChange).toHaveBeenLastCalledWith(0)
    })

    it('can be off', async () => {
      const onChange = vi.fn()
      const onKeyDown = vi.fn()
      const { root } = render({ keyboard: false, defaultValue: 2, onChange, onKeyDown })
      const event = await fireKey(root, KeyCode.RIGHT)
      expect(event.defaultPrevented).toBe(false)
      expect(onChange).not.toHaveBeenCalled()
      expect(onKeyDown).toHaveBeenCalledTimes(1)
    })
  })

  describe('focus', () => {
    it('is exposed and marks the current star', async () => {
      const onFocus = vi.fn()
      const onBlur = vi.fn()
      const { root, rate, click } = render({ allowHalf: true, onFocus, onBlur })
      mockLayout(root)
      rate.value.focus()
      await nextTick()
      expect(document.activeElement).toBe(root)
      expect(onFocus.mock.calls).toEqual([[]])
      expect(getStars(root)[0].className).toBe('vc-rate-star vc-rate-star-focused')
      await click(1, 25)
      expect(getStars(root)[1].className).toBe('vc-rate-star vc-rate-star-half vc-rate-star-active vc-rate-star-focused')
      await click(1, 35)
      expect(getLevels(root)).toBe('1 1* 0 0 0')
      rate.value.blur()
      await nextTick()
      expect(document.activeElement).toBe(document.body)
      expect(onBlur.mock.calls).toEqual([[]])
      expect(getLevels(root)).toBe('1 1 0 0 0')
    })

    it('starts with autoFocus, unless disabled', () => {
      const { root } = render({ autoFocus: true })
      expect(document.activeElement).toBe(root)
      wrapper.unmount()
      render({ autoFocus: true, disabled: true })
      expect(document.activeElement).toBe(document.body)
    })
  })

  it('does nothing while disabled', async () => {
    const handlers = { onChange: vi.fn(), onHoverChange: vi.fn(), onFocus: vi.fn(), onBlur: vi.fn(), onKeyDown: vi.fn() }
    const onMouseLeave = vi.fn()
    const { root, state, rate, click, hover } = render({ defaultValue: 2, disabled: true, onMouseLeave, ...handlers })
    expect(root.className).toBe('vc-rate vc-rate-disabled')
    expect([root, ...root.querySelectorAll('[role]')].every(el => el.getAttribute('tabindex') === '-1')).toBe(true)
    rate.value.focus()
    expect(document.activeElement).toBe(document.body)
    await click(3)
    await hover(3)
    await fireKey(root, KeyCode.RIGHT)
    await fireKey(getStars(root)[3].firstElementChild!, KeyCode.ENTER)
    // By the mouse, as -1 is still focusable
    root.focus()
    root.blur()
    await fireMouse('mouseleave', root)
    expect(getLevels(root)).toBe('1 1 0 0 0')
    for (const handler of Object.values(handlers))
      expect(handler).not.toHaveBeenCalled()
    expect(onMouseLeave).toHaveBeenCalledTimes(1)

    state.disabled = false
    await nextTick()
    expect(root.className).toBe('vc-rate')
    await click(3)
    expect(getLevels(root)).toBe('1 1 1 1 0')
  })

  describe('character', () => {
    it('is any content', async () => {
      const { root, state } = render({ count: 1, character: 'A' })
      const texts = () => Array.from(root.querySelectorAll('li > div > div'), el => el.textContent)
      expect(texts()).toEqual(['A', 'A'])
      for (const [character, text] of [[1, '1'], [<b>B</b>, 'B'], [['a', <i>b</i>], 'ab'], [() => 'f', 'f'], [null, ''], ['C', 'C']] as const) {
        state.character = character
        await nextTick()
        expect(texts()).toEqual([text, text])
      }
    })

    it('is created with the state of its star', async () => {
      const character = vi.fn(({ index, value }: any) => <b>{index < value ? 'on' : 'off'}</b>)
      const { root, hover } = render({ count: 3, defaultValue: 1, character })
      const texts = () => Array.from(root.querySelectorAll('.vc-rate-star-second'), el => el.textContent)
      expect({ ...character.mock.calls[0][0] }).toEqual({ disabled: undefined, prefixCls: 'vc-rate-star', index: 0, count: 3, value: 1 })
      expect(texts()).toEqual(['on', 'off', 'off'])
      await hover(1)
      expect(texts()).toEqual(['on', 'on', 'off'])
    })

    it.each([
      ['one', (Icon: any) => <Icon />],
      ['a list', (Icon: any) => ['a', <Icon />]],
    ])('mounts and unmounts %s of components in every place', async (_, create) => {
      const alive = new Set<number>()
      let id = 0
      const Icon = defineComponent(() => {
        const own = ++id
        onMounted(() => alive.add(own))
        onUnmounted(() => alive.delete(own))
        return () => <b class="icon" />
      })
      const { root, state } = render({ count: 2, character: create(Icon) })
      const check = (count: number) => {
        expect(root.querySelectorAll('.icon')).toHaveLength(count)
        expect(alive.size).toBe(count)
      }
      check(4)
      Object.assign(state, { value: 1, count: 3 })
      await nextTick()
      check(6)
      state.count = 1
      await nextTick()
      check(2)
      state.character = 'x'
      await nextTick()
      check(0)
    })

    it('shows components', async () => {
      const onMounted = vi.fn()
      const Icon = defineComponent({ props: ['n'], mounted: onMounted, setup: (props: any) => () => <b>{props.n}</b> })
      const { root, state } = render({ count: 2, character: <Icon n={1} /> })
      expect(root.textContent).toBe('1111')
      expect(onMounted).toHaveBeenCalledTimes(4)
      state.character = <Icon n={2} />
      await nextTick()
      expect(root.textContent).toBe('2222')
      expect(onMounted).toHaveBeenCalledTimes(4)
    })
  })

  describe('characterRender', () => {
    it('wraps a star', async () => {
      const onChange = vi.fn()
      const characterRender = vi.fn((origin: any, star: any) => createNode(Wrap, () => ({ title: `${star.index}/${star.value}` }), { default: () => origin }))
      const { root, state, click, hover } = render({ count: 3, defaultValue: 1, characterRender, onChange })
      const titles = () => Array.from(root.querySelectorAll('.wrap'), el => el.getAttribute('title'))
      expect(titles()).toEqual(['0/1', '1/1', '2/1'])
      expect(getStars(root)).toHaveLength(3)
      expect(Object.keys(characterRender.mock.calls[0][1])).toEqual(expect.arrayContaining(['value', 'index', 'prefixCls', 'allowHalf', 'disabled', 'character', 'onClick', 'onHover', 'focused', 'count']))
      await hover(1)
      expect(getLevels(root)).toBe('1 1 0')
      expect(titles()).toEqual(['0/2', '1/2', '2/2'])
      await click(2)
      expect(onChange.mock.calls).toEqual([[3]])
      expect(getLevels(root)).toBe('1 1 1')

      state.characterRender = (origin: any) => origin
      await nextTick()
      expect(root.querySelector('.wrap')).toBeNull()
      expect(getLevels(root)).toBe('1 1 1')
      state.characterRender = undefined
      await nextTick()
      expect(getLevels(root)).toBe('1 1 1')
    })

    it('measures halves by what it renders', async () => {
      const onChange = vi.fn()
      const { root, click } = render({ allowHalf: true, onChange, characterRender: (origin: any) => createNode(Wrap, undefined, { default: () => origin }) })
      root.querySelectorAll('.wrap').forEach((wrap, index) => {
        wrap.getBoundingClientRect = () => ({ left: 100 * index, top: 0 }) as DOMRect
        Object.defineProperty(wrap, 'clientWidth', { value: 100 })
      })
      await click(1, 145)
      await click(1, 155)
      expect(onChange.mock.calls).toEqual([[1.5], [2]])
    })

    it('may render nothing', () => {
      const { root } = render({ count: 2, characterRender: (origin: any, { index }: any) => index ? origin : null })
      expect(getStars(root)).toHaveLength(1)
    })

    // In Vapor the star is a component instance, which no vnode can hold
    it.skipIf(isVapor)('gives a node for the children of another one', async () => {
      const { root, hover } = render({ count: 2, characterRender: (origin: any) => <span class="wrap">{origin}</span> })
      expect(root.querySelectorAll('.wrap > li')).toHaveLength(2)
      await hover(0)
      expect(getLevels(root)).toBe('1 0')
    })

    // In Vapor the star is a component instance, which has no props to add
    it.skipIf(isVapor)('gives a node that takes attributes, listeners and a ref', async () => {
      const onChange = vi.fn()
      const listeners = { onClick: vi.fn(), onMouseenter: vi.fn() }
      const star = ref()
      const characterRender = (origin: any) => cloneVNode(origin, { 'class': 'more', 'data-x': '1', 'ref': star, ...listeners })
      const { root, state, click } = render({ count: 1, characterRender, onChange })
      const [li] = getStars(root)
      expect(li.className).toBe('vc-rate-star vc-rate-star-zero more')
      expect(li.dataset.x).toBe('1')
      expect(star.value.$el ?? star.value).toBe(li)
      // Vue drops a bubbling event in the millisecond its listener was added
      await new Promise(resolve => setTimeout(resolve, 5))
      const event = await click(0)
      expect(listeners.onClick.mock.calls).toEqual([[event]])
      expect(onChange).toHaveBeenCalledTimes(1)
      await fireMouse('mouseenter', li)
      expect(listeners.onMouseenter).toHaveBeenCalled()
      state.disabled = true
      await nextTick()
      await click(0)
      expect(listeners.onClick).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenCalledTimes(1)

      state.characterRender = (origin: any) => origin
      await nextTick()
      expect(getStars(root)[0]).toBe(li)
      expect(getAttributes(li)).toEqual({ class: 'vc-rate-star vc-rate-star-full' })
    })
  })
})
