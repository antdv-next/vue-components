import type { CollapseProps } from '../src'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { cloneVNode, defineComponent, h, nextTick, ref, shallowRef } from 'vue'
import Collapse, { Panel } from '../src'

const isVapor = !!(Collapse as any).__vapor

/** Without the anchors, which are not the same in both modes. */
function html(wrapper: any) {
  return wrapper.element.outerHTML.replace(/<!--.*?-->/g, '').replace(' style=""', '')
}

function find(wrapper: any, name: string, index = 0) {
  return wrapper.findAll(`.vc-collapse-${name}`)[index]
}

const actives = (wrapper: any) => wrapper.findAll('.vc-collapse-item').map((item: any) => item.classes('vc-collapse-item-active'))

describe('collapse structure', () => {
  it('renders every part with its attributes in order', async () => {
    const wrapper = mount(Collapse, {
      props: {
        items: [
          { 'key': 'a', 'label': 'A', 'extra': 'E', 'children': 'a', 'id': 'panel-a', 'style': { top: '1px' }, 'role': 'group', 'class': 'own', 'headerClass': 'head', 'data-x': 1 } as any,
          { key: 'b', label: 'B', children: 'b', showArrow: false, collapsible: 'disabled' },
        ],
        defaultActiveKey: 'a',
        classNames: { header: 'h', title: 't', body: 'b', icon: 'i' },
        styles: { header: { top: '2px' }, title: { top: '3px' }, body: { top: '4px' }, icon: { top: '5px' } },
      },
      attrs: { 'class': 'root', 'style': 'left: 1px', 'data-y': 2, 'aria-label': 'L', 'title': 'dropped' },
      global: { stubs: { transition: false } },
    })
    expect(html(wrapper)).toBe(
      '<div class="vc-collapse root" style="left: 1px;" data-y="2" aria-label="L">'
      + '<div id="panel-a" style="top: 1px;" role="group" data-x="1" class="vc-collapse-item vc-collapse-item-active own">'
      + '<div class="head vc-collapse-header h" style="top: 2px;" role="button" aria-expanded="true" aria-controls="test-id" aria-disabled="false" tabindex="0">'
      + '<div class="vc-collapse-expand-icon i" style="top: 5px;"><i class="arrow"></i></div>'
      + '<span class="vc-collapse-title t" style="top: 3px;">A</span>'
      + '<div class="vc-collapse-extra">E</div>'
      + '</div>'
      + '<div class="vc-collapse-panel vc-collapse-panel-active" id="test-id"><div class="vc-collapse-body b" style="top: 4px;">a</div></div>'
      + '</div>'
      + '<div class="vc-collapse-item vc-collapse-item-disabled">'
      + '<div class="vc-collapse-header vc-collapse-collapsible-disabled h" style="top: 2px;" role="button" aria-expanded="false" aria-disabled="true" tabindex="-1">'
      + '<span class="vc-collapse-title t" style="top: 3px;">B</span>'
      + '</div>'
      + '</div>'
      + '</div>',
    )
  })

  it.each([
    ['header', ['expand-icon', 'title']],
    ['icon', ['expand-icon']],
  ] as const)('puts the trigger with `collapsible` "%s"', async (collapsible, triggers) => {
    const wrapper = mount(Collapse, { props: { collapsible, accordion: true, items: [{ label: 'A', children: 'a' }] } })
    const trigger = find(wrapper, triggers.at(-1)!)
    expect(wrapper.attributes('role')).toBe('tablist')
    expect(wrapper.findAll('[role="tab"]').map(el => el.element)).toEqual(triggers.map(name => find(wrapper, name).element))
    expect(find(wrapper, 'header').attributes()).toEqual({ class: `vc-collapse-header vc-collapse-collapsible-${collapsible}` })
    await trigger.trigger('keydown', { key: 'Enter' })
    expect(trigger.attributes('aria-expanded')).toBe('true')
    expect(find(wrapper, 'panel').attributes('role')).toBe('tabpanel')
  })

  it('follows its props', async () => {
    const onChange = vi.fn()
    const items = [{ key: 'a', label: 'A', children: 'a' }, { key: 'b', label: 'B', children: 'b' }]
    const wrapper = mount(Collapse, { props: { items, defaultActiveKey: ['a'], onChange } })
    const element = find(wrapper, 'item').element

    await wrapper.setProps({ prefixCls: 'x', classNames: { title: 't' }, styles: { body: { top: '1px' } } } as any)
    expect(wrapper.element.className).toBe('x')
    expect(wrapper.find('.x-item').element).toBe(element)
    expect(wrapper.find('.x-title').classes()).toContain('t')
    expect(wrapper.find('.x-body').attributes('style')).toBe('top: 1px;')

    await wrapper.setProps({ prefixCls: undefined, activeKey: 'b' })
    expect(actives(wrapper)).toEqual([false, true])
    await wrapper.setProps({ items: [{ key: 'b', label: 'B2', children: 'b2', extra: 'E' }, { key: 'c', label: 'C', forceRender: true, children: 'c' }] })
    expect(wrapper.findAll('.vc-collapse-title').map(el => el.text())).toEqual(['B2', 'C'])
    expect(wrapper.findAll('.vc-collapse-body').map(el => el.text())).toEqual(['b2', 'c'])
    expect(wrapper.findAll('.vc-collapse-extra')).toHaveLength(1)
    await wrapper.setProps({ collapsible: 'disabled' })
    expect(wrapper.findAll('.vc-collapse-item-disabled')).toHaveLength(2)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('follows attributes that come later', async () => {
    const wrapper = mount(Collapse, { props: { items: [{ key: 'a' }] } })
    await wrapper.setProps({ 'aria-label': 'L', 'items': [{ 'key': 'a', 'data-x': 1 }] } as any)
    expect(wrapper.attributes('aria-label')).toBe('L')
    expect(find(wrapper, 'item').attributes('data-x')).toBe('1')
    const panel = mount(Panel, { props: { prefixCls: 'p' } })
    await panel.setProps({ 'data-y': 2, 'id': 'i' } as any)
    expect(panel.attributes()).toEqual({ 'class': 'p-item', 'data-y': '2', 'id': 'i' })
  })

  it('changes several panels, and one of an accordion', async () => {
    const onChange = vi.fn()
    const items = [{ key: 1, label: 'A' }, { key: '2', label: 'B' }, { label: 'C' }]
    const wrapper = mount(Collapse, { props: { items, onChange } })
    await find(wrapper, 'header', 0).trigger('click')
    await find(wrapper, 'header', 2).trigger('click')
    // The key of an item without one is its index
    expect(actives(wrapper)).toEqual([true, true, true])
    await find(wrapper, 'header', 0).trigger('click')
    await wrapper.setProps({ accordion: true })
    expect(actives(wrapper)).toEqual([false, true, true])
    await find(wrapper, 'header', 0).trigger('click')
    expect(actives(wrapper)).toEqual([true, false, false])
    expect(onChange.mock.calls.map(([keys]) => [...keys])).toEqual([['1'], ['1', '2'], ['2'], ['1']])
  })

  // The parent is expected to follow `onChange`
  it('opens a panel even if `activeKey` stays the same', async () => {
    const wrapper = mount(Collapse, { props: { items: [{ key: 'a' }, { key: 'b' }], activeKey: ['a'] } })
    await find(wrapper, 'header', 1).trigger('click')
    expect(actives(wrapper)).toEqual([true, true])
    await wrapper.setProps({ activeKey: ['b'] })
    expect(actives(wrapper)).toEqual([false, true])
    await wrapper.setProps({ activeKey: undefined })
    expect(actives(wrapper)).toEqual([false, false])
  })

  it('updates a component of `expandIcon` that was cloned', async () => {
    const Arrow = defineComponent({
      props: { open: Boolean },
      setup: props => () => h('b', props.open ? 'open' : 'closed'),
    })
    // JSX, as `h` keeps its vnodes out of the block of the template
    const expandIcon = ({ isActive }: any) => cloneVNode(<Arrow open={!!isActive} />, { class: 'cloned' })
    const items = [{ key: 'a', label: 'A', children: 'a' }]
    const wrapper = mount(Collapse, { props: { items, expandIcon } })
    const icon = () => wrapper.find('.vc-collapse-expand-icon .cloned').text()
    expect(icon()).toBe('closed')
    await wrapper.find('.vc-collapse-header').trigger('click')
    expect(icon()).toBe('open')
    await wrapper.find('.vc-collapse-header').trigger('click')
    expect(icon()).toBe('closed')
    wrapper.unmount()
  })

  it('passes the props of the panel to `expandIcon`', async () => {
    const expandIcon = (props: any) => props.header === 'C' ? null : h('b', `${props.panelKey}${props.header}${!!props.isActive}${props.prefixCls}`)
    const items = [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }, { key: 'c', label: 'C' }]
    const wrapper = mount(Collapse, { props: { items, expandIcon } })
    const icons = () => wrapper.findAll('.vc-collapse-expand-icon').map(el => el.element.innerHTML.replace(/<!--.*?-->/g, ''))
    expect(icons()).toEqual(['<b>aAfalsevc-collapse</b>', '<b>bBfalsevc-collapse</b>'])
    const icon = find(wrapper, 'expand-icon').element
    await find(wrapper, 'header').trigger('click')
    expect(icons()).toEqual(['<b>aAtruevc-collapse</b>', '<b>bBfalsevc-collapse</b>'])
    expect(find(wrapper, 'expand-icon').element).toBe(icon)

    await wrapper.setProps({ items: [{ key: 'a', label: 'C' }, { key: 'c', label: 'D' }] })
    expect(icons()).toEqual(['<b>cDfalsevc-collapse</b>'])
    await wrapper.setProps({ expandIcon: undefined })
    expect(icons()).toEqual(['<i class="arrow"></i>', '<i class="arrow"></i>'])
  })

  it('keeps the content while it is closed, and drops it with destroyOnHidden', async () => {
    const items = [{ key: 'a', label: 'A', children: 'a' }, { key: 'b', label: 'B', children: 'b', destroyOnHidden: false }]
    const wrapper = mount(Collapse, { props: { items, defaultActiveKey: ['a', 'b'] }, global: { stubs: { transition: true } } })
    const panel = () => wrapper.findAll('.vc-collapse-panel').map(el => [el.text(), (el.element as HTMLElement).style.display])
    const toggle = async () => {
      await find(wrapper, 'header', 0).trigger('click')
      await find(wrapper, 'header', 1).trigger('click')
    }
    const [first] = wrapper.findAll('.vc-collapse-panel').map(el => el.element)
    await toggle()
    expect(panel()).toEqual([['a', 'none'], ['b', 'none']])
    await toggle()
    expect(panel()).toEqual([['a', ''], ['b', '']])
    expect(find(wrapper, 'panel').element).toBe(first)

    await wrapper.setProps({ destroyOnHidden: true })
    await toggle()
    await vi.waitFor(() => expect(panel()).toEqual([['b', 'none']]))
  })

  it('sets the refs of the items', async () => {
    const a = ref()
    const b = vi.fn()
    // Shallow, or Vue unwraps the ref of the item
    const items = shallowRef<CollapseProps['items']>([{ key: 'a', ref: a }, { key: 'b', ref: b as any }])
    const wrapper = mount(() => <Collapse items={items.value} />)
    await nextTick()
    const nodes = wrapper.findAll('.vc-collapse-item').map(el => el.element)
    expect(a.value.ref).toBe(nodes[0])
    expect(b.mock.lastCall![0].ref).toBe(nodes[1])
    items.value = []
    await nextTick()
    expect(a.value).toBeNull()
    expect(b.mock.lastCall![0]).toBeNull()
  })

  it('takes nodes and lists as content', async () => {
    const wrapper = mount(Collapse, {
      props: {
        defaultActiveKey: ['a', 'b'],
        items: [
          { key: 'a', label: h('b', 'A'), extra: [h('i', '1'), '2'] as any, children: h('p', 'a') },
          { key: 'b', label: ['B', h('b', 'b')] as any, extra: true as any, children: [h('p', '1'), h('p', '2')] as any },
          { key: 'c', extra: false as any },
        ] satisfies CollapseProps['items'],
      },
    })
    const inner = (name: string) => wrapper.findAll(`.vc-collapse-${name}`).map(el => el.element.innerHTML.replace(/<!--.*?-->/g, ''))
    expect(inner('title')).toEqual(['<b>A</b>', 'B<b>b</b>', ''])
    expect(inner('extra')).toEqual(['<i>1</i>2'])
    expect(inner('body')).toEqual(['<p>a</p>', '<p>1</p><p>2</p>'])
    await wrapper.setProps({ items: [{ key: 'a', label: 'T', children: 'x' }, { key: 'b', label: h('b', 'B'), children: h('p', '3') }] })
    expect(inner('title')).toEqual(['T', '<b>B</b>'])
    expect(inner('body')).toEqual(['x', '<p>3</p>'])
  })

  it('renders a panel on its own', async () => {
    const onItemClick = vi.fn()
    const wrapper = mount(Panel, { props: { prefixCls: 'p', header: 'H', children: 'c', panelKey: 'k', onItemClick }, attrs: { 'data-x': 1 } })
    expect(wrapper.vm.ref).toBe(wrapper.element)
    expect(wrapper.attributes()).toEqual({ 'class': 'p-item', 'data-x': '1' })
    expect(wrapper.find('.p-panel').exists()).toBe(false)
    await wrapper.find('.p-header').trigger('click')
    expect(onItemClick).toHaveBeenCalledWith('k')
    await wrapper.setProps({ isActive: true, class: 'c', header: 'H2' })
    expect(wrapper.classes()).toEqual(['p-item', 'p-item-active', 'c'])
    expect(wrapper.find('.p-title').text()).toBe('H2')
    expect(wrapper.find('.p-panel').text()).toBe('c')
  })
})

describe('collapse motion', () => {
  it('runs the hooks of `openMotion`, but not at first', async () => {
    const log: string[] = []
    const items = [{ key: 'a', children: 'a' }]
    const openMotion = {
      css: false,
      onBeforeEnter: () => log.push('before-enter'),
      onEnter: (_: Element, done: () => void) => {
        log.push('enter')
        done()
      },
      onAfterEnter: () => log.push('after-enter'),
      onBeforeLeave: () => log.push('before-leave'),
      onLeave: (_: Element, done: () => void) => {
        log.push('leave')
        done()
      },
      onAfterLeave: () => log.push('after-leave'),
    }
    const wrapper = mount(Collapse, { props: { items, openMotion, defaultActiveKey: 'a' }, global: { stubs: { transition: false } }, attachTo: document.body })
    await nextTick()
    expect(log).toEqual([])
    const header = find(wrapper, 'header')
    for (let i = 0; i < 2; i++) {
      await header.trigger('click')
      expect(log.splice(0)).toEqual(['before-leave', 'leave', 'after-leave'])
      expect(find(wrapper, 'panel').element.style.display).toBe('none')
      await header.trigger('click')
      expect(log.splice(0)).toEqual(['before-enter', 'enter', 'after-enter'])
    }
    await wrapper.setProps({ destroyOnHidden: true })
    await header.trigger('click')
    expect(log.splice(0)).toEqual(['before-leave', 'leave', 'after-leave'])
    expect(wrapper.find('.vc-collapse-panel').exists()).toBe(false)
    await header.trigger('click')
    expect(log.splice(0)).toEqual(['before-enter', 'enter', 'after-enter'])
    await header.trigger('click')
    expect(log.splice(0)).toEqual(['before-leave', 'leave', 'after-leave'])
    wrapper.unmount()

    // The panel is created when it opens for the first time
    const lazy = mount(Collapse, { props: { items, openMotion }, global: { stubs: { transition: false } }, attachTo: document.body })
    await find(lazy, 'header').trigger('click')
    expect(log.splice(0)).toEqual(['before-enter', 'enter', 'after-enter'])
    lazy.unmount()
  })
})

// A slot of Vapor renders nodes, and has no elements that could be read
describe.skipIf(isVapor)('collapse with child elements', () => {
  it('merges the props of the collapse and of the panels', async () => {
    const onChange = vi.fn()
    const onItemClick = vi.fn()
    const wrapper = mount(() => (
      <Collapse
        onChange={onChange}
        defaultActiveKey="b"
        collapsible="header"
        classNames={{ title: 't', body: 'b' }}
        styles={{ title: { top: '1px' } }}
        expandIcon={({ isActive }: any) => <b>{String(!!isActive)}</b>}
      >
        <Panel key="a" header="A" headerClass="ha" class="own" classNames={{ title: 'ta' }} styles={{ title: { left: '1px' } }} onItemClick={onItemClick} extra="E">
          <p>a</p>
        </Panel>
        text
        <Panel key="b" header="B" collapsible="disabled">b</Panel>
        <Panel header="C" collapsible="icon" destroyOnHidden>c</Panel>
      </Collapse>
    ))
    expect(wrapper.text()).toContain('text')
    expect(actives(wrapper)).toEqual([false, true, false])
    expect(find(wrapper, 'item').classes()).toContain('own')
    expect(find(wrapper, 'header').classes()).toContain('ha')
    expect(find(wrapper, 'title').attributes('style')).toBe('top: 1px; left: 1px;')
    expect(find(wrapper, 'title').classes()).toEqual(['vc-collapse-title', 't', 'ta'])
    expect(find(wrapper, 'extra').text()).toBe('E')
    expect(wrapper.findAll('.vc-collapse-expand-icon').map(el => el.text())).toEqual(['false', 'true', 'false'])

    await find(wrapper, 'title').trigger('click')
    expect(onItemClick).toHaveBeenCalledWith('a')
    expect([...onChange.mock.lastCall![0]]).toEqual(['b', 'a'])
    expect(find(wrapper, 'body').html()).toBe('<div class="vc-collapse-body b">\n  <p>a</p>\n</div>')
    await find(wrapper, 'title', 1).trigger('click')
    expect(onChange).toHaveBeenCalledTimes(1)
    // Its key is its index, and the text before it counts
    await find(wrapper, 'expand-icon', 2).trigger('click')
    expect([...onChange.mock.lastCall![0]]).toEqual(['b', 'a', '3'])
  })

  it('updates the content of the elements', async () => {
    const text = ref('a')
    const more = ref(false)
    const wrapper = mount(() => (
      <Collapse defaultActiveKey={['1', '2']}>
        <Panel key="1" header={text.value}>{text.value}</Panel>
        {more.value ? <Panel key="2" header="2">2</Panel> : null}
      </Collapse>
    ))
    text.value = 'b'
    more.value = true
    await nextTick()
    expect(wrapper.findAll('.vc-collapse-title').map(el => el.text())).toEqual(['b', '2'])
    expect(wrapper.findAll('.vc-collapse-body').map(el => el.text())).toEqual(['b', '2'])
  })
})
