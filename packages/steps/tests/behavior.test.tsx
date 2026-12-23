import createNode from '@v-c/util/dist/createNode'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, markRaw, nextTick, reactive } from 'vue'
import Steps from '../src'
import Item from './Item.vue'
import Reversed from './Reversed.vue'
import Root from './Root.vue'
import Wrap from './Wrap.vue'

const isVapor = !!(Steps as any).__vapor

/** The state is reactive, so that one source works in both modes. */
function mountSteps(initial: Record<string, any> = {}) {
  const state = reactive<Record<string, any>>({ items: [{ title: 'A' }, { title: 'B' }, { title: 'C' }], ...initial })
  const wrapper = mount(() => <Steps {...state as any} />, { attachTo: document.body })
  return {
    state,
    wrapper,
    root: () => wrapper.find('.vc-steps').element as HTMLElement,
    items: () => wrapper.findAll<HTMLElement>('.vc-steps-item').map(item => item.element),
  }
}

describe('steps behavior', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  describe('root', () => {
    it('merges its classes and styles, and forwards attributes', async () => {
      const onClick = vi.fn()
      const { root, state } = mountSteps({
        'className': 'cls',
        'rootClassName': 'root-cls',
        'classNames': { root: 'semantic' },
        'class': 'attr',
        'style': { color: 'red', top: '1px' },
        'styles': { root: { color: 'blue' } },
        'data-a': '1',
        onClick,
      })
      expect(root().className).toBe('vc-steps vc-steps-horizontal vc-steps-title-horizontal root-cls cls semantic attr')
      expect(root().style.cssText).toBe('color: blue; top: 1px;')
      expect(root().dataset.a).toBe('1')
      root().click()
      expect(onClick).toHaveBeenCalledTimes(1)

      delete state['data-a']
      Object.assign(state, { orientation: 'vertical', titlePlacement: 'vertical', class: undefined, className: 'other', styles: undefined })
      await nextTick()
      expect(root().className).toBe('vc-steps vc-steps-vertical vc-steps-title-horizontal root-cls other semantic')
      expect(root().style.color).toBe('red')
      expect(root().hasAttribute('data-a')).toBe(false)
    })

    it('uses other components for the root and the items', async () => {
      const { state, wrapper, root, items } = mountSteps({ components: { root: Root, item: Item } })
      expect(root().tagName).toBe('OL')
      expect(root().dataset.custom).toBe('')
      expect(items().map(item => item.tagName)).toEqual(['LI', 'LI', 'LI'])
      state.components = { root: 'main', item: 'article' }
      await nextTick()
      expect(wrapper.find('main.vc-steps > article.vc-steps-item > .vc-steps-item-wrapper').exists()).toBe(true)
    })
  })

  it('updates the content of a component for the items', async () => {
    const onChange = vi.fn()
    const { state, items } = mountSteps({ components: { item: markRaw(Item) }, onChange })
    const [a] = items()
    state.current = 1
    state.items = [{ title: 'A2', subTitle: 'sub', content: 'content', classNames: { icon: 'own-icon' } }, { title: 'B' }]
    await nextTick()
    expect(items()[0]).toBe(a)
    expect(a.className).toContain('vc-steps-item-finish')
    expect(Array.from(a.querySelectorAll('[class*="title"], [class*="content"]'), el => el.textContent)).toEqual(['A2', 'sub', 'content'])
    expect(a.querySelector('.own-icon')!.className).toBe('vc-steps-item-icon own-icon')
    expect(a.querySelector('.vc-steps-item-rail')!.className).toContain('rail-process')
    a.click()
    expect(onChange).toHaveBeenLastCalledWith(0)
  })

  it('updates the content of a component for the items that stays the same itself', async () => {
    const { state, items } = mountSteps({ components: { item: markRaw(Item) } })
    state.items = [{ title: 'A2' }, { title: 'B' }]
    await nextTick()
    expect(items()[0]!.textContent).toBe('A2')
  })

  describe('status', () => {
    const getStatuses = (items: HTMLElement[]) => items.map(item => item.className.match(/item-(wait|process|finish|error)/)![1])

    it('follows current, initial, status and the items', async () => {
      const { items, state } = mountSteps({ current: 1 })
      expect(getStatuses(items())).toEqual(['finish', 'process', 'wait'])
      expect(items().map(item => item.classList.contains('vc-steps-item-active'))).toEqual([false, true, false])
      state.current = 2
      state.status = 'error'
      await nextTick()
      expect(getStatuses(items())).toEqual(['finish', 'finish', 'error'])
      state.initial = 1
      await nextTick()
      expect(getStatuses(items())).toEqual(['finish', 'error', 'wait'])
      state.items = [{ title: 'A', status: 'error' }, { title: 'B' }]
      await nextTick()
      expect(getStatuses(items())).toEqual(['error', 'error'])
    })

    it('gives the rail the status of the next step, or of its own', async () => {
      const state = reactive({ reverse: false })
      const wrapper = mount(() => (
        <Reversed reverse={state.reverse}>
          <Steps current={1} items={[{ title: 'A' }, { title: 'B' }, { title: 'C' }]} />
        </Reversed>
      ))
      const rails = () => wrapper.findAll('.vc-steps-item-rail').map(rail => rail.attributes('class'))
      expect(rails()).toEqual(['vc-steps-item-rail vc-steps-item-rail-process', 'vc-steps-item-rail vc-steps-item-rail-wait'])
      state.reverse = true
      await nextTick()
      expect(rails()).toEqual(['vc-steps-item-rail vc-steps-item-rail-finish', 'vc-steps-item-rail vc-steps-item-rail-process'])
    })
  })

  describe('items', () => {
    it('have classes and styles on every part', () => {
      const names = ['item', 'itemWrapper', 'itemIcon', 'itemSection', 'itemHeader', 'itemTitle', 'itemSubtitle', 'itemRail', 'itemContent']
      const own = ['root', 'wrapper', 'icon', 'section', 'header', 'title', 'subtitle', 'rail', 'content']
      const { wrapper } = mountSteps({
        classNames: Object.fromEntries(names.map(name => [name, `all-${name}`])),
        styles: Object.fromEntries(names.map(name => [name, { top: '1px', left: '1px' }])),
        items: [{
          title: 'A',
          subTitle: 'sub',
          content: 'content',
          class: 'cls',
          style: { right: '3px' },
          classNames: Object.fromEntries(own.map(name => [name, `own-${name}`])),
          styles: Object.fromEntries(own.map(name => [name, { top: '2px' }])),
        }, {}],
      })
      const parts = names.map((name, i) => wrapper.find<HTMLElement>(`.all-${name}.own-${own[i]}`).element)
      expect(parts.map(part => part.className)).toEqual([
        'vc-steps-item vc-steps-item-process vc-steps-item-active cls all-item own-root',
        ...['wrapper', 'icon', 'section', 'header', 'title', 'subtitle'].map((name, i) => `vc-steps-item-${name} all-${names[i + 1]} own-${name}`),
        'vc-steps-item-rail vc-steps-item-rail-wait all-itemRail own-rail',
        'vc-steps-item-content all-itemContent own-content',
      ])
      expect(parts.map(part => part.style.cssText)).toEqual([
        'top: 2px; left: 1px; right: 3px;',
        ...Array.from({ length: 8 }).fill('top: 2px; left: 1px;'),
      ])
      expect(parts[6]!.title).toBe('sub')
      expect(wrapper.findAll('.vc-steps-item')[1]!.classes()).toContain('vc-steps-item-empty-header')
    })

    it('forward their other keys', async () => {
      const onMouseenter = vi.fn()
      const { state, items } = mountSteps({ items: [{ 'title': 'A', 'data-a': '1', 'id': 'x', onMouseenter }] })
      expect(items()[0]!.id).toBe('x')
      expect(items()[0]!.dataset.a).toBe('1')
      items()[0]!.dispatchEvent(new MouseEvent('mouseenter'))
      expect(onMouseenter).toHaveBeenCalledTimes(1)
      state.items = [{ 'title': 'A', 'data-a': '2' }]
      await nextTick()
      expect(items()[0]!.id).toBe('')
      expect(items()[0]!.dataset.a).toBe('2')
    })

    it('keep their own listeners next to the ones of a clickable step', () => {
      const onKeydown = vi.fn()
      const onChange = vi.fn()
      const { items } = mountSteps({ items: [{ title: 'A' }, { title: 'B', onKeydown }], onChange })
      items()[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      expect(onKeydown).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledTimes(1)
    })

    it('render any kind of content', async () => {
      const { state, wrapper } = mountSteps({
        items: [
          { title: <b>vnode</b>, subTitle: <i>sub</i>, description: 'description', content: 0 },
          { title: 0, description: ['x', 1] },
          { title: '', subTitle: null },
        ],
      })
      expect(wrapper.find('.vc-steps-item-title > b').text()).toBe('vnode')
      expect(wrapper.find('.vc-steps-item-subtitle > i').text()).toBe('sub')
      expect(wrapper.find('.vc-steps-item-subtitle').attributes('title')).toBeUndefined()
      expect(wrapper.findAll('.vc-steps-item-title').map(el => el.text())).toEqual(['vnode', '0', ''])
      expect(wrapper.findAll('.vc-steps-item-content').map(el => el.text())).toEqual(['0', 'x1'])
      expect(wrapper.findAll('.vc-steps-item-subtitle')).toHaveLength(1)

      state.items = [{ title: 'text' }, { title: <u>new</u>, content: 'content' }]
      await nextTick()
      expect(wrapper.findAll('.vc-steps-item-title').map(el => el.text())).toEqual(['text', 'new'])
      expect(wrapper.find('.vc-steps-item-title > u').exists()).toBe(true)
      expect(wrapper.findAll('.vc-steps-item-content').map(el => el.text())).toEqual(['content'])
    })

    it('are only clickable with a listener', async () => {
      const onChange = vi.fn()
      const onClick = vi.fn()
      const { state, items } = mountSteps({ items: [{ onClick }, {}, { onClick, disabled: true }] })
      const roles = () => items().map(item => `${item.getAttribute('role')} ${item.getAttribute('tabindex')}`)
      expect(roles()).toEqual(['button 0', 'null null', 'null null'])
      items().forEach(item => item.click())
      expect(onClick).toHaveBeenCalledTimes(1)

      state.onChange = onChange
      await nextTick()
      expect(roles()).toEqual(['button 0', 'button 0', 'null null'])
      items().forEach(item => item.click())
      // Not for the current one
      expect(onChange.mock.calls).toEqual([[1]])
      expect(onClick).toHaveBeenCalledTimes(2)

      state.onChange = undefined
      await nextTick()
      expect(roles()).toEqual(['button 0', 'null null', 'null null'])
      items()[1]!.click()
      expect(onChange).toHaveBeenCalledTimes(1)
    })
  })

  describe('render functions', () => {
    it('iconRender gets the default icon, the info and the component for icons', async () => {
      const iconRender = vi.fn((node: any, { index, active, item, components: { Icon } }: any) => index === 0
        ? node
        : createNode(Icon, () => ({ 'class': 'mine', 'style': { right: '1px' }, 'data-index': index, 'foreign': 'x' }), {
            default: () => createNode(Wrap, () => ({ title: `${item.status} ${active} ${item.content}` })),
          }))
      const { state, wrapper } = mountSteps({
        items: [{ title: 'A' }, { title: 'B', description: 'text', classNames: { icon: 'own' }, styles: { icon: { top: '1px' } } }],
        classNames: { itemIcon: 'all' },
        iconRender,
      })
      const icons = wrapper.findAll<HTMLElement>('.vc-steps-item-icon')
      expect(icons[0]!.attributes('class')).toBe('vc-steps-item-icon all')
      expect(icons[1]!.attributes()).toEqual({ 'class': 'vc-steps-item-icon all own mine', 'style': 'top: 1px; right: 1px;', 'data-index': '1' })
      expect(icons[1]!.find('section').attributes('title')).toBe('wait false text')

      state.current = 1
      await nextTick()
      expect(wrapper.find('section').attributes('title')).toBe('process true text')
      state.iconRender = undefined
      await nextTick()
      expect(wrapper.find('section').exists()).toBe(false)
      expect(wrapper.findAll('.vc-steps-item-icon')).toHaveLength(2)
    })

    it('itemRender gets the item and the info', async () => {
      const itemRender = vi.fn((node: any, { item, index, active }: any) => createNode(Wrap, () => ({ title: `${index} ${active} ${item.content}` }), { default: () => node }))
      const onChange = vi.fn()
      const { state, wrapper, items } = mountSteps({ items: [{ title: 'A', description: 'text' }, { title: 'B' }], itemRender, onChange })
      expect(wrapper.findAll('section').map(el => el.attributes('title'))).toEqual(['0 true text', '1 false undefined'])
      expect(wrapper.findAll('section > .vc-steps-item > .vc-steps-item-wrapper')).toHaveLength(2)
      items()[1]!.click()
      expect(onChange).toHaveBeenCalledWith(1)
      state.current = 1
      await nextTick()
      expect(wrapper.findAll('section').map(el => el.attributes('title'))).toEqual(['0 false text', '1 true undefined'])
      expect(items()[1]!.className).toContain('vc-steps-item-active')
    })

    it('itemWrapperRender gets the wrapper', async () => {
      const { state, wrapper } = mountSteps({
        itemWrapperRender: (node: any) => createNode(Wrap, () => ({}), { default: () => node }),
        classNames: { itemIcon: 'all' },
      })
      expect(wrapper.findAll('.vc-steps-item > section > .vc-steps-item-wrapper .all')).toHaveLength(3)
      state.current = 2
      await nextTick()
      expect(wrapper.findAll('section .vc-steps-item-rail-process')).toHaveLength(1)
      state.itemWrapperRender = (node: any) => [node, 'after']
      await nextTick()
      expect(wrapper.findAll('.vc-steps-item > .vc-steps-item-wrapper')).toHaveLength(3)
      expect(wrapper.findAll('.vc-steps-item')[0]!.text()).toBe('Aafter')
    })

    // In Vapor a node is no vnode, so it can be neither cloned nor the child of one
    it.skipIf(isVapor)('get nodes that can be cloned', () => {
      const onClick = vi.fn()
      const { wrapper, items } = mountSteps({
        items: [{ title: 'A', style: { top: '1px' } }],
        onChange: () => {},
        itemRender: (node: any) => <p>{cloneVNode(node, { title: 'item', class: 'cloned', style: { left: '1px' }, onClick })}</p>,
        itemWrapperRender: (node: any) => cloneVNode(node, { title: 'wrapper', class: 'cloned' }),
        iconRender: (node: any) => cloneVNode(node, { title: 'icon', class: 'cloned' }),
      })
      expect(items()[0]!.parentElement!.tagName).toBe('P')
      expect(items()[0]!.className).toMatch(/^vc-steps-item .* cloned$/)
      expect(items()[0]!.style.cssText).toBe('top: 1px; left: 1px;')
      expect(wrapper.findAll('.cloned').map(el => el.attributes('title'))).toEqual(['item', 'wrapper', 'icon'])
      expect(wrapper.find('.vc-steps-item-wrapper').attributes('class')).toBe('vc-steps-item-wrapper cloned')
      items()[0]!.click()
      expect(onClick).toHaveBeenCalledTimes(1)
    })
  })
})
