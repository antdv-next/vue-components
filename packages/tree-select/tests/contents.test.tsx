import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, onUnmounted, ref } from 'vue'
import { clickNode, createTreeData, element, flush, mountSelect, prefix, query, queryAll, tags, texts, titles, treeNode } from './util'

const content = () => query(`.${prefix}-content`)

describe('treeSelect contents', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('shows icons, and passes the state of the node', async () => {
    const wrapper = await mountSelect({
      open: true,
      treeCheckable: () => element('i', '+'),
      showTreeIcon: true,
      treeIcon: ({ data }: any) => element('b', `icon ${data.value}`),
      switcherIcon: ({ expanded, isLeaf }: any) => isLeaf ? null : element('u', expanded ? 'open' : 'closed'),
    })
    expect(texts(`.${prefix}-tree-iconEle b`)).toEqual(['icon a', 'icon b'])
    expect(texts(`.${prefix}-tree-checkbox i`)).toEqual(['+', '+'])
    expect(texts(`.${prefix}-tree-switcher u`)).toEqual(['closed'])
    await clickNode('A', 'switcher')
    expect(texts(`.${prefix}-tree-switcher u`)).toEqual(['open', 'closed'])
    await wrapper.setProps({ showTreeIcon: false })
    expect(queryAll(`.${prefix}-tree-iconEle`)).toHaveLength(0)
    wrapper.unmount()
  })

  it('renders `treeTitleRender` in the tree and in the selector', async () => {
    const suffix = ref('!')
    const onChange = vi.fn()
    const wrapper = await mountSelect({
      open: true,
      multiple: true,
      value: ['a', 'gone'],
      onChange,
      treeTitleRender: (node: any) => element('strong', `${node.title ?? node.value}${suffix.value}`, { class: 'own' }),
    })
    expect(texts(`.${prefix}-tree-title strong.own`)).toEqual(['A!', 'B!'])
    // Values that are not in the tree come first
    expect(tags()).toEqual(['gone!', 'A!'])
    expect(queryAll(`.${prefix}-selection-item-content .own`)).toHaveLength(2)

    suffix.value = '?'
    await flush()
    expect(texts(`.${prefix}-tree-title strong.own`)).toEqual(['A?', 'B?'])
    expect(tags()).toEqual(['gone?', 'A?'])

    // The label of a node which is gone stays
    await wrapper.setProps({ treeData: [{ title: 'B', value: 'b' }] })
    await flush()
    expect(tags()).toEqual(['a?', 'gone?'])
    wrapper.unmount()
  })

  it('takes text, nothing and lists from `treeTitleRender`', async () => {
    const treeTitleRender = vi.fn((node: any) => node?.render?.())
    const wrapper = await mountSelect({
      open: true,
      multiple: true,
      treeTitleRender,
      value: ['text', 'zero', 'none', 'list'],
      treeData: [
        { title: 'a', value: 'text', render: () => 'Text' },
        { title: 'b', value: 'zero', render: () => 0 },
        { title: 'c', value: 'none', render: () => null },
        { title: 'd', value: 'list', render: () => [element('i', 1), null, 'two'] },
      ],
    })
    expect(titles()).toEqual(['Text', 'b', 'c', '1two'])
    expect(tags()).toEqual(['Text', '0', 'none', '1two'])
    expect(query(`.${prefix}-selection-item`).title).toBe('Text')
    wrapper.unmount()
  })

  it('gives plain titles to `onChange` with `treeTitleRender`', async () => {
    const onChange = vi.fn()
    const wrapper = await mountSelect({ open: true, treeTitleRender: (node: any) => `<${node?.title}>`, onChange })
    await clickNode('<A>')
    expect(onChange.mock.lastCall!.slice(0, 2)).toEqual(['a', ['<A>']])
    expect(content().textContent).toBe('<A>')
    wrapper.unmount()
  })

  it('removes the components of the titles', async () => {
    let mounted = 0
    const Title = defineComponent({
      props: { text: String },
      setup(props) {
        mounted += 1
        onUnmounted(() => mounted -= 1)
        return () => h('em', props.text)
      },
    })
    const wrapper = await mountSelect({ open: true, multiple: true, treeTitleRender: (node: any) => <Title text={node?.title} />, value: ['a', 'b'] })
    expect(tags()).toEqual(['A', 'B'])
    expect(mounted).toBe(4)
    await wrapper.setProps({ value: ['b'] })
    await flush()
    await wrapper.setProps({ treeData: createTreeData() })
    await flush()
    expect(tags()).toEqual(['B'])
    expect(mounted).toBe(3)
    wrapper.unmount()
    await flush()
    expect(mounted).toBe(0)
  })

  it('shows a component as the title of the data', async () => {
    const treeData = [{ title: () => element('em', 'E'), value: 'e' }]
    const wrapper = await mountSelect({ open: true, value: 'e', treeData })
    expect(query(`.${prefix}-tree-title em`).textContent).toBe('E')
    expect(content().querySelector('em')!.textContent).toBe('E')
    wrapper.unmount()
  })

  it('has custom content for the empty list, the popup and the tags', async () => {
    const wrapper = await mountSelect({
      open: true,
      multiple: true,
      value: ['a', 'b'],
      treeData: [],
      notFoundContent: element('p', 'empty'),
      popupRender: (menu: any) => menu,
      tagRender: ({ value, label, onClose }: any) => h('span', { class: 'own-tag', onClick: onClose }, `${label}:${value}`),
    })
    expect(query(`.${prefix}-empty p`).textContent).toBe('empty')
    expect(texts('.own-tag')).toEqual(['a:a', 'b:b'])
    await wrapper.setProps({ treeData: createTreeData() })
    await flush()
    expect(texts('.own-tag')).toEqual(['A:a', 'B:b'])
    query('.own-tag').click()
    await flush()
    expect(texts('.own-tag')).toEqual(['B:b'])
    wrapper.unmount()
  })

  it('puts class names and styles on the nodes', async () => {
    const wrapper = await mountSelect({
      open: true,
      value: 'a',
      classNames: { content: 'c-content', popup: { item: 'c-item', itemTitle: 'c-title' } },
      styles: { content: { color: 'red' }, popup: { item: { color: 'blue' }, itemTitle: { color: 'green' } } },
    })
    expect(content().className).toContain('c-content')
    expect(content().style.color).toBe('red')
    expect(treeNode('A').className).toContain('c-item')
    expect(treeNode('A').style.color).toBe('blue')
    expect(query('.c-title').style.color).toBe('green')
    await wrapper.setProps({ classNames: undefined, styles: undefined })
    await nextTick()
    expect(content().className).not.toContain('c-content')
    expect(treeNode('A').className).not.toContain('c-item')
    expect(treeNode('A').style.color).toBe('')
    wrapper.unmount()
  })
})
