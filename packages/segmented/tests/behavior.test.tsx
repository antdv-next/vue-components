import type { SegmentedProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, nextTick, reactive } from 'vue'
import Segmented from '../src'
import Wrap from './Wrap.vue'

/** The state is reactive, so that one source works in both modes. */
function mountSegmented(initial: Partial<SegmentedProps> & Record<string, any> = {}) {
  const state = reactive<Record<string, any>>({ options: ['a', 'b', 'c'], ...initial })
  const wrapper = mount(() => <Segmented {...state as any} />, {
    attachTo: document.body,
    global: { stubs: { transition: false } },
  })
  const inputs = () => wrapper.findAll<HTMLInputElement>('.vc-segmented-item-input')
  return {
    state,
    wrapper,
    root: () => wrapper.find('.vc-segmented').element as HTMLElement,
    items: () => wrapper.findAll<HTMLElement>('.vc-segmented-item').map(item => item.element),
    inputs,
    checked: () => inputs().map(input => input.element.checked),
    keydown: (key: string) => inputs()[0]!.trigger('keydown', { key }),
  }
}

describe('segmented behavior', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  describe('root', () => {
    it('has its role, label and orientation, and forwards attributes', async () => {
      const onClick = vi.fn()
      const { root, state } = mountSegmented({ 'id': 'root', 'data-a': '1', 'class': 'custom', 'style': { color: 'red' }, onClick })
      const el = root()
      expect(el.getAttribute('role')).toBe('radiogroup')
      expect(el.getAttribute('aria-label')).toBe('segmented control')
      expect(el.getAttribute('aria-orientation')).toBe('horizontal')
      expect(el.getAttribute('tabindex')).toBe('0')
      expect(el.id).toBe('root')
      expect(el.className).toBe('vc-segmented custom custom')
      expect(el.style.color).toBe('red')
      el.click()
      expect(onClick).toHaveBeenCalledTimes(1)

      Object.assign(state, { 'data-a': '2', 'class': 'other', 'style': { color: 'blue' }, 'aria-label': 'mine', 'data-b': '3' })
      await nextTick()
      expect(el.dataset).toMatchObject({ a: '2', b: '3' })
      expect(el.className).toBe('vc-segmented other other')
      expect(el.style.color).toBe('blue')
      expect(el.getAttribute('aria-label')).toBe('mine')

      state['aria-label'] = undefined
      delete state['aria-label']
      delete state['data-b']
      await nextTick()
      expect(el.getAttribute('aria-label')).toBe('segmented control')
      expect(el.hasAttribute('data-b')).toBe(false)
    })

    it('follows direction, vertical, disabled and prefixCls', async () => {
      const { root, state, wrapper } = mountSegmented({ direction: 'rtl', vertical: true, disabled: true })
      const el = root()
      expect(el.className).toBe('vc-segmented vc-segmented-rtl vc-segmented-disabled vc-segmented-vertical')
      expect(el.getAttribute('aria-orientation')).toBe('vertical')
      expect(el.hasAttribute('tabindex')).toBe(false)

      Object.assign(state, { direction: 'ltr', vertical: false, disabled: false, prefixCls: 'my' })
      await nextTick()
      expect(el.className).toBe('my')
      expect(el.getAttribute('aria-orientation')).toBe('horizontal')
      expect(el.getAttribute('tabindex')).toBe('0')
      expect(wrapper.findAll('.my-group > .my-item > .my-item-label')).toHaveLength(3)
    })
  })

  describe('options', () => {
    it('renders raw and labeled ones with their title', () => {
      const { wrapper } = mountSegmented({
        name: 'group',
        options: [
          'text',
          0,
          { value: 'x', label: 'Label' },
          { value: 'y', label: 'Label', title: 'Title' },
          { value: 'z', label: <b>node</b> },
          { value: 'f', label: () => <i>fn</i> },
        ],
      })
      const labels = wrapper.findAll<HTMLElement>('.vc-segmented-item-label').map(label => label.element)
      expect(labels.map(label => label.textContent)).toEqual(['text', '0', 'Label', 'Label', 'node', 'fn'])
      expect(labels.slice(0, 5).map(label => label.getAttribute('title'))).toEqual(['text', '0', 'Label', 'Title', null])
      expect(labels[4]!.querySelector('b')).toBeTruthy()
      expect(labels[5]!.querySelector('i')).toBeTruthy()
      expect(wrapper.findAll('input[type="radio"][name="group"]')).toHaveLength(6)
    })

    it('puts classes, styles and other keys of an option on its item', () => {
      const { items, wrapper } = mountSegmented({
        options: [{ 'value': 'a', 'label': 'A', 'class': 'opt', 'style': { top: '1px' }, 'data-a': '1' }, { value: 'b', label: 'B', disabled: true }],
        classNames: { item: 'cls-item', label: 'cls-label' },
        styles: { item: { color: 'red' }, label: { color: 'blue' } },
      })
      const [first, second] = items()
      expect(first!.className).toBe('opt opt vc-segmented-item cls-item vc-segmented-item-selected vc-segmented-item-selected-text')
      expect(first!.style.cssText).toBe('top: 1px; color: red;')
      expect(first!.dataset.a).toBe('1')
      expect(second!.className).toBe('vc-segmented-item cls-item vc-segmented-item-disabled vc-segmented-item cls-item')
      const label = wrapper.find<HTMLElement>('.vc-segmented-item-label').element
      expect(label.className).toBe('vc-segmented-item-label cls-label')
      expect(label.style.color).toBe('blue')
    })

    it('follows new options', async () => {
      const { state, items, checked } = mountSegmented({ defaultValue: 'b' })
      state.options = ['b', { value: 'd', label: 'D', disabled: true }]
      await nextTick()
      expect(items().map(item => item.textContent)).toEqual(['b', 'D'])
      expect(checked()).toEqual([true, false])
    })
  })

  describe('value', () => {
    it('changes by itself when uncontrolled', async () => {
      const onChange = vi.fn()
      const { inputs, checked, items } = mountSegmented({ defaultValue: 'b', onChange })
      expect(checked()).toEqual([false, true, false])
      await inputs()[2]!.setValue()
      expect(onChange.mock.calls).toEqual([['c']])
      expect(checked()).toEqual([false, false, true])
      expect(items().map(item => item.classList.contains('vc-segmented-item-selected'))).toEqual([false, false, true])
    })

    it('follows a controlled value, and has none once it is released', async () => {
      const { state, checked } = mountSegmented({ value: 'b', defaultValue: 'c' })
      expect(checked()).toEqual([false, true, false])
      state.value = 'c'
      await nextTick()
      expect(checked()).toEqual([false, false, true])
      state.value = undefined
      await nextTick()
      expect(checked()).toEqual([false, false, false])
    })

    it('does not change when disabled', async () => {
      const onChange = vi.fn()
      const { inputs, checked } = mountSegmented({ disabled: true, onChange })
      expect(inputs().every(input => input.element.disabled)).toBe(true)
      inputs()[1]!.element.dispatchEvent(new Event('change'))
      await nextTick()
      expect(onChange).not.toHaveBeenCalled()
      expect(checked()).toEqual([true, false, false])
    })
  })

  describe('keyboard', () => {
    it('moves in both directions, around the ends and over disabled options', async () => {
      const onChange = vi.fn()
      const { keydown } = mountSegmented({ options: ['a', { value: 'b', label: 'B', disabled: true }, 'c'], onChange })
      for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Enter'])
        await keydown(key)
      expect(onChange.mock.calls.flat()).toEqual(['c', 'a', 'c', 'a'])
    })

    it('marks the selected item as focused after Tab only', async () => {
      const { inputs, items } = mountSegmented({ defaultValue: 'b' })
      const focused = () => items().map(item => item.classList.contains('vc-segmented-item-focused'))
      const input = inputs()[1]!
      await input.trigger('focus')
      expect(focused()).toEqual([false, false, false])
      await input.trigger('keyup', { key: 'a' })
      expect(focused()).toEqual([false, false, false])
      await input.trigger('keyup', { key: 'Tab' })
      expect(focused()).toEqual([false, true, false])
      await input.trigger('blur')
      expect(focused()).toEqual([false, false, false])
      await input.trigger('focus')
      expect(focused()).toEqual([false, true, false])
      items()[1]!.dispatchEvent(new MouseEvent('mousedown'))
      await nextTick()
      expect(focused()).toEqual([false, false, false])
    })
  })

  describe('itemRender', () => {
    it('wraps the node of an item', async () => {
      const itemRender = vi.fn((node: any, { item }: any) => item.tip
        ? createNode(Wrap, () => ({ title: item.tip }), { default: () => node })
        : node)
      const { state, wrapper, inputs, checked } = mountSegmented({
        options: ['a', { value: 'b', label: 'B', tip: 'tip' }],
        itemRender,
      })
      expect(itemRender.mock.calls[1]![1].item).toMatchObject({ value: 'b', label: 'B', title: 'B', tip: 'tip' })
      expect(wrapper.find('section').attributes('title')).toBe('tip')
      expect(wrapper.find('section > label > input + div').text()).toBe('B')
      expect(wrapper.findAll('label')).toHaveLength(2)

      await inputs()[1]!.setValue()
      expect(checked()).toEqual([false, true])
      expect(wrapper.find('section > label').classes()).toContain('vc-segmented-item-selected')
      state.options = ['a', { value: 'b', label: 'C', tip: 'other' }]
      await nextTick()
      expect(wrapper.find('section').attributes('title')).toBe('other')
      expect(wrapper.find('section').text()).toBe('C')
      wrapper.unmount()
      expect(document.querySelector('label')).toBeNull()
    })

    it('gives the other keys of an option to what is returned', () => {
      const option = { 'value': 'a', 'label': 'A', 'disabled': true, 'class': 'opt', 'data-a': '1' }
      const render = (itemRender: any) => mountSegmented({ options: [option], defaultValue: 'b', itemRender }).wrapper
      const item = 'opt opt vc-segmented-item'
      const isVapor = !!(Segmented as any).__vapor

      const wrapped = render((node: any) => createNode(Wrap, () => ({}), { default: () => node }))
      expect(wrapped.find('section').attributes()).toEqual(isVapor ? {} : { 'class': item, 'data-a': '1' })
      // In Vapor they stay with the node, as they cannot reach the component around it
      const { 'class': cls, 'data-a': data } = wrapped.find('label').attributes()
      expect([cls, data]).toEqual(isVapor
        ? [`${item} vc-segmented-item-disabled ${item}`, '1']
        : [`${item} vc-segmented-item-disabled`, undefined])

      const plain = render((node: any) => node)
      expect(plain.find('label').attributes()).toMatchObject({ 'class': `${item} vc-segmented-item-disabled ${item}`, 'data-a': '1' })
    })

    it('may render something else, or nothing', async () => {
      const { state, wrapper } = mountSegmented({ itemRender: (_node: any, { item }: any) => `${item.value};` })
      expect(wrapper.text()).toBe('a;b;c;')
      state.itemRender = () => null
      await nextTick()
      expect(wrapper.text()).toBe('')
      expect(wrapper.findAll('label')).toHaveLength(0)
    })

    // In Vapor the node is no vnode, so it can be neither cloned nor the child of one
    it.skipIf((Segmented as any).__vapor)('may clone the node or put it into a vnode', () => {
      const { items } = mountSegmented({
        itemRender: (node: any, { item }: any) => {
          const cloned = cloneVNode(node, { 'data-value': item.value, 'class': 'cloned' })
          return item.value === 'c' ? <p>{cloned}</p> : cloned
        },
      })
      const labels = items().filter(item => item.tagName === 'LABEL')
      expect(labels.map(item => item.dataset.value)).toEqual(['a', 'b', 'c'])
      expect(labels.every(item => item.classList.contains('cloned'))).toBe(true)
      expect(labels[2]!.parentElement!.tagName).toBe('P')
    })
  })

  describe('thumb', () => {
    /** jsdom has no layout: every item is 100px wide and 20px high. */
    function mockLayout() {
      const getIndex = (el: HTMLElement) => Array.from(document.querySelectorAll('.vc-segmented-item')).indexOf(el)
      const define = (key: string, get: (this: HTMLElement) => any) => vi.spyOn(HTMLElement.prototype, key as any, 'get').mockImplementation(get as any)
      define('offsetParent', () => document.body)
      define('offsetLeft', function () {
        return getIndex(this) * 100
      })
      define('offsetTop', function () {
        return getIndex(this) * 20
      })
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: any) {
        return this.classList.contains('vc-segmented-item') ? 100 : 300
      })
      vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (this: any) {
        return this.classList.contains('vc-segmented-item') ? 20 : 60
      })
    }
    afterEach(() => {
      vi.restoreAllMocks()
    })

    const getThumbs = () => Array.from(document.querySelectorAll<HTMLElement>('.vc-segmented-thumb'))
      .filter(el => el.style.display !== 'none')
    const getVars = (el: HTMLElement) => ['start', 'active'].map(name => ['left', 'width', 'top', 'height']
      .map(key => el.style.getPropertyValue(`--thumb-${name}-${key}`)))
    const selected = () => document.querySelectorAll('.vc-segmented-item-selected').length

    it('moves from the former item to the new one', async () => {
      mockLayout()
      const { state, items } = mountSegmented({ value: 'a' })
      await nextTick()
      expect(getThumbs()).toHaveLength(0)

      state.value = 'c'
      await nextTick()
      await nextTick()
      const [thumb] = getThumbs()
      expect(getVars(thumb!)).toEqual([['0px', '100px', '0px', '0px'], ['200px', '100px', '200px', '0px']])
      expect(thumb!.className).toContain('vc-segmented-thumb-motion-appear')
      expect(thumb!.style.transform).toBe('translateX(var(--thumb-start-left))')
      expect(thumb!.nextElementSibling).toBe(items()[0])
      // The item itself is not selected until the thumb is there
      expect(selected()).toBe(0)

      await vi.waitFor(() => expect(thumb!.style.transform).toBe('translateX(var(--thumb-active-left))'))
      await vi.waitFor(() => expect(selected()).toBe(1))
      expect(getThumbs()).toHaveLength(0)
    })

    it('starts again from the middle of a motion', async () => {
      mockLayout()
      const { state } = mountSegmented({ value: 'a' })
      await nextTick()
      state.value = 'c'
      await nextTick()
      await nextTick()
      const [first] = getThumbs()
      state.value = 'b'
      await nextTick()
      await nextTick()
      const thumbs = getThumbs()
      expect(thumbs).toHaveLength(1)
      expect(thumbs[0]).not.toBe(first)
      expect(thumbs[0]!.dataset.motionKey).toBe('2')
      expect(getVars(thumbs[0]!)[1]![0]).toBe('100px')
      await vi.waitFor(() => expect(selected()).toBe(1))
      expect(getThumbs()).toHaveLength(0)
    })

    it('moves along the other axis when vertical, and from the right in rtl', async () => {
      mockLayout()
      const { state, wrapper } = mountSegmented({ value: 'a', vertical: true })
      await nextTick()
      state.value = 'b'
      await nextTick()
      await nextTick()
      expect(getVars(getThumbs()[0]!)).toEqual([['0px', '0px', '0px', '20px'], ['20px', '0px', '20px', '20px']])
      expect(getThumbs()[0]!.style.transform).toBe('translateY(var(--thumb-start-top))')
      await vi.waitFor(() => expect(selected()).toBe(1))

      Object.assign(state, { vertical: false, direction: 'rtl', value: 'c' })
      await nextTick()
      await nextTick()
      expect(getVars(getThumbs()[0]!).map(([left]) => left)).toEqual(['-100px', '0px'])
      wrapper.unmount()
    })

    it('does not move without a former item', async () => {
      mockLayout()
      const { state } = mountSegmented({ value: 'none' })
      await nextTick()
      state.value = 'b'
      await nextTick()
      await nextTick()
      expect(getThumbs()).toHaveLength(0)
      expect(selected()).toBe(1)
    })
  })
})
